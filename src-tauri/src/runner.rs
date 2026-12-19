use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CompilerInfo {
    pub language: String,
    pub available: bool,
    pub binary_path: String,
    pub version: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ExecutionRequest {
    pub language: String,
    pub source_code: String,
    pub stdin_input: String,
    pub timeout_ms: Option<u64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ExecutionResult {
    pub success: bool,
    pub compiled: bool,
    pub timed_out: bool,
    pub exit_code: Option<i32>,
    pub stdout: String,
    pub stderr: String,
    pub compile_error: String,
    pub compile_time_ms: u64,
    pub run_time_ms: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TestCaseInput {
    pub id: String,
    pub label: String,
    pub stdin_input: String,
    pub expected_output: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TestCaseResult {
    pub id: String,
    pub label: String,
    pub passed: bool,
    pub timed_out: bool,
    pub actual_output: String,
    pub expected_output: String,
    pub stderr: String,
    pub run_time_ms: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TestSuiteResult {
    pub compiled: bool,
    pub compile_error: String,
    pub compile_time_ms: u64,
    pub passed_count: usize,
    pub total_count: usize,
    pub results: Vec<TestCaseResult>,
}

struct TempWorkspace {
    path: PathBuf,
}

impl TempWorkspace {
    fn new() -> Result<Self, String> {
        let dir = std::env::temp_dir()
            .join("dryrun-studio-sandbox")
            .join(Uuid::new_v4().to_string());
        fs::create_dir_all(&dir)
            .map_err(|e| format!("Failed to create sandbox directory: {}", e))?;
        Ok(Self { path: dir })
    }
}

impl Drop for TempWorkspace {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.path);
    }
}

fn probe_binary(bin: &str, version_arg: &str) -> (bool, String, String) {
    let which_out = Command::new("which").arg(bin).output();
    let resolved_path = match which_out {
        Ok(out) if out.status.success() => {
            String::from_utf8_lossy(&out.stdout).trim().to_string()
        }
        _ => String::new(),
    };

    if resolved_path.is_empty() {
        return (false, String::new(), "Not found in PATH".to_string());
    }

    match Command::new(&resolved_path).arg(version_arg).output() {
        Ok(out) => {
            let combined = if !out.stdout.is_empty() {
                String::from_utf8_lossy(&out.stdout).to_string()
            } else {
                String::from_utf8_lossy(&out.stderr).to_string()
            };
            let first_line = combined.lines().next().unwrap_or("Detected").trim().to_string();
            (out.status.success(), resolved_path, first_line)
        }
        Err(e) => (false, resolved_path, format!("Failed to probe: {}", e)),
    }
}

pub fn detect_compilers() -> Vec<CompilerInfo> {
    let (cpp_ok, cpp_path, cpp_ver) = probe_binary("clang++", "--version");
    let (py_ok, py_path, py_ver) = probe_binary("python3", "--version");
    let (javac_ok, javac_path, javac_ver) = probe_binary("javac", "-version");
    let (java_ok, _, _) = probe_binary("java", "-version");

    vec![
        CompilerInfo {
            language: "cpp".to_string(),
            available: cpp_ok,
            binary_path: cpp_path,
            version: cpp_ver,
        },
        CompilerInfo {
            language: "python".to_string(),
            available: py_ok,
            binary_path: py_path,
            version: py_ver,
        },
        CompilerInfo {
            language: "java".to_string(),
            available: javac_ok && java_ok,
            binary_path: javac_path,
            version: javac_ver,
        },
    ]
}

struct ProcessOutput {
    exit_code: Option<i32>,
    stdout: String,
    stderr: String,
    timed_out: bool,
    elapsed_ms: u64,
}

fn run_with_timeout(
    mut cmd: Command,
    stdin_data: &str,
    timeout_ms: u64,
) -> Result<ProcessOutput, String> {
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let start = Instant::now();
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to spawn process: {}", e))?;

    if let Some(mut child_stdin) = child.stdin.take() {
        let _ = child_stdin.write_all(stdin_data.as_bytes());
    }

    let mut stdout_pipe = child.stdout.take();
    let mut stderr_pipe = child.stderr.take();

    let stdout_handle = thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(ref mut r) = stdout_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });

    let stderr_handle = thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(ref mut r) = stderr_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });

    let deadline = start + Duration::from_millis(timeout_ms);
    let mut timed_out = false;
    let mut exit_code = None;

    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                exit_code = status.code();
                break;
            }
            Ok(None) => {
                if Instant::now() >= deadline {
                    timed_out = true;
                    let _ = child.kill();
                    let _ = child.wait();
                    break;
                }
                thread::sleep(Duration::from_millis(10));
            }
            Err(e) => {
                let _ = child.kill();
                return Err(format!("Process wait error: {}", e));
            }
        }
    }

    let elapsed_ms = start.elapsed().as_millis() as u64;
    let stdout_bytes = stdout_handle.join().unwrap_or_default();
    let stderr_bytes = stderr_handle.join().unwrap_or_default();

    // Limit captured output to 256 KB so accidental infinite prints cannot freeze the UI
    let stdout_str = String::from_utf8_lossy(&stdout_bytes[..stdout_bytes.len().min(262_144)]).to_string();
    let stderr_str = String::from_utf8_lossy(&stderr_bytes[..stderr_bytes.len().min(262_144)]).to_string();

    Ok(ProcessOutput {
        exit_code,
        stdout: stdout_str,
        stderr: stderr_str,
        timed_out,
        elapsed_ms,
    })
}

enum PreparedProgram {
    Cpp { binary_path: PathBuf },
    Python { script_path: PathBuf },
    Java { class_dir: PathBuf },
}

fn prepare_and_compile(
    workspace: &Path,
    language: &str,
    source_code: &str,
) -> Result<(PreparedProgram, u64), (String, u64)> {
    match language {
        "cpp" => {
            let src = workspace.join("main.cpp");
            let bin = workspace.join("main_bin");
            fs::write(&src, source_code)
                .map_err(|e| (format!("Failed to write main.cpp: {}", e), 0))?;

            let mut cmd = Command::new("clang++");
            cmd.arg("-std=c++17")
                .arg("-O2")
                .arg("-Wall")
                .arg(&src)
                .arg("-o")
                .arg(&bin)
                .current_dir(workspace);

            let res = run_with_timeout(cmd, "", 12_000)
                .map_err(|e| (format!("clang++ invocation error: {}", e), 0))?;

            if res.timed_out {
                return Err(("C++ compilation timed out (>12s)".to_string(), res.elapsed_ms));
            }
            if res.exit_code != Some(0) {
                return Err((res.stderr, res.elapsed_ms));
            }
            Ok((PreparedProgram::Cpp { binary_path: bin }, res.elapsed_ms))
        }
        "python" => {
            let script = workspace.join("main.py");
            fs::write(&script, source_code)
                .map_err(|e| (format!("Failed to write main.py: {}", e), 0))?;
            Ok((PreparedProgram::Python { script_path: script }, 0))
        }
        "java" => {
            let src = workspace.join("Main.java");
            fs::write(&src, source_code)
                .map_err(|e| (format!("Failed to write Main.java: {}", e), 0))?;

            let mut cmd = Command::new("javac");
            cmd.arg(&src).current_dir(workspace);

            let res = run_with_timeout(cmd, "", 15_000)
                .map_err(|e| (format!("javac invocation error: {}", e), 0))?;

            if res.timed_out {
                return Err(("Java compilation timed out (>15s)".to_string(), res.elapsed_ms));
            }
            if res.exit_code != Some(0) {
                return Err((res.stderr, res.elapsed_ms));
            }
            Ok((
                PreparedProgram::Java {
                    class_dir: workspace.to_path_buf(),
                },
                res.elapsed_ms,
            ))
        }
        other => Err((
            format!(
                "Language '{}' is not executable locally; switch to C++, Python, or Java.",
                other
            ),
            0,
        )),
    }
}

fn execute_prepared(
    program: &PreparedProgram,
    stdin_input: &str,
    timeout_ms: u64,
) -> Result<ProcessOutput, String> {
    match program {
        PreparedProgram::Cpp { binary_path } => {
            let mut cmd = Command::new(binary_path);
            if let Some(dir) = binary_path.parent() {
                cmd.current_dir(dir);
            }
            run_with_timeout(cmd, stdin_input, timeout_ms)
        }
        PreparedProgram::Python { script_path } => {
            let mut cmd = Command::new("python3");
            cmd.arg("-u").arg(script_path);
            if let Some(dir) = script_path.parent() {
                cmd.current_dir(dir);
            }
            run_with_timeout(cmd, stdin_input, timeout_ms)
        }
        PreparedProgram::Java { class_dir } => {
            let mut cmd = Command::new("java");
            cmd.arg("-Xmx256m")
                .arg("-cp")
                .arg(class_dir)
                .arg("Main")
                .current_dir(class_dir);
            run_with_timeout(cmd, stdin_input, timeout_ms)
        }
    }
}

pub fn execute_code(req: ExecutionRequest) -> Result<ExecutionResult, String> {
    let workspace = TempWorkspace::new()?;
    let timeout_ms = req.timeout_ms.unwrap_or(2500).clamp(300, 10_000);

    match prepare_and_compile(&workspace.path, &req.language, &req.source_code) {
        Ok((prepared, compile_time_ms)) => {
            let run = execute_prepared(&prepared, &req.stdin_input, timeout_ms)?;
            let success = !run.timed_out && run.exit_code == Some(0);
            let mut stderr = run.stderr;
            if run.timed_out {
                if !stderr.is_empty() {
                    stderr.push('\n');
                }
                stderr.push_str(&format!("Execution timed out after {} ms (possible infinite loop).", timeout_ms));
            }
            Ok(ExecutionResult {
                success,
                compiled: true,
                timed_out: run.timed_out,
                exit_code: run.exit_code,
                stdout: run.stdout,
                stderr,
                compile_error: String::new(),
                compile_time_ms,
                run_time_ms: run.elapsed_ms,
            })
        }
        Err((compile_error, compile_time_ms)) => Ok(ExecutionResult {
            success: false,
            compiled: false,
            timed_out: false,
            exit_code: None,
            stdout: String::new(),
            stderr: String::new(),
            compile_error,
            compile_time_ms,
            run_time_ms: 0,
        }),
    }
}

fn normalize_output(s: &str) -> String {
    s.lines()
        .map(|l| l.trim_end())
        .collect::<Vec<_>>()
        .join("\n")
        .trim()
        .to_string()
}

pub fn run_test_suite(
    language: String,
    source_code: String,
    test_cases: Vec<TestCaseInput>,
    timeout_ms: Option<u64>,
) -> Result<TestSuiteResult, String> {
    let workspace = TempWorkspace::new()?;
    let timeout = timeout_ms.unwrap_or(2500).clamp(300, 10_000);
    let total_count = test_cases.len();

    match prepare_and_compile(&workspace.path, &language, &source_code) {
        Ok((prepared, compile_time_ms)) => {
            let mut results = Vec::with_capacity(total_count);
            let mut passed_count = 0;

            for tc in test_cases {
                let run = execute_prepared(&prepared, &tc.stdin_input, timeout)?;
                let actual = normalize_output(&run.stdout);
                let expected = normalize_output(&tc.expected_output);
                let passed = !run.timed_out && run.exit_code == Some(0) && actual == expected;
                if passed {
                    passed_count += 1;
                }
                let mut stderr = run.stderr;
                if run.timed_out {
                    if !stderr.is_empty() {
                        stderr.push('\n');
                    }
                    stderr.push_str(&format!("Timed out after {} ms", timeout));
                }
                results.push(TestCaseResult {
                    id: tc.id,
                    label: tc.label,
                    passed,
                    timed_out: run.timed_out,
                    actual_output: actual,
                    expected_output: expected,
                    stderr,
                    run_time_ms: run.elapsed_ms,
                });
            }

            Ok(TestSuiteResult {
                compiled: true,
                compile_error: String::new(),
                compile_time_ms,
                passed_count,
                total_count,
                results,
            })
        }
        Err((compile_error, compile_time_ms)) => Ok(TestSuiteResult {
            compiled: false,
            compile_error,
            compile_time_ms,
            passed_count: 0,
            total_count,
            results: Vec::new(),
        }),
    }
}
