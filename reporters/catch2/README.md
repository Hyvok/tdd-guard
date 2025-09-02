# TDD Guard Catch2 Reporter

C++ Catch2 test reporter that captures test results for TDD Guard validation.

## Requirements

- Node.js 18+
- [TDD Guard](https://github.com/nizos/tdd-guard) installed globally
- Catch2 C++ testing framework

## Installation

### From npm (when available)

```bash
npm install -g tdd-guard-catch2
```

### Local Installation (Development/Beta)

If tdd-guard-catch2 is not yet published to npm, you can install it locally:

```bash
# Clone or download the TDD Guard repository
git clone https://github.com/nizos/tdd-guard.git
cd tdd-guard/reporters/catch2

# Install dependencies and build
npm install
npm run build

# Create global link
npm link

# Verify installation
tdd-guard-catch2 --version
```

Alternatively, install directly from a local path:

```bash
# Install from local directory
npm install -g /path/to/tdd-guard/reporters/catch2

# Or use without installing (direct node execution)
alias tdd-guard-catch2='node /path/to/tdd-guard/reporters/catch2/dist/cli.js'
```

## Usage

### Manual Usage (Simplest Approach)

The simplest way to use tdd-guard-catch2 is to run it manually when needed:

```bash
# Run your tests and pipe output to tdd-guard-catch2
./my_tests --reporter xml 2>&1 | tdd-guard-catch2

# With project root for projects in subdirectories
./my_tests --reporter xml 2>&1 | tdd-guard-catch2 --project-root /absolute/path/to/project/root
```

### Build System Integration (Optional)

For convenience, you can integrate tdd-guard-catch2 into your build system, but this is entirely optional.

#### CMake Integration

**Optional:** Add to your `CMakeLists.txt` if you want automated integration:

```cmake
# Enable testing
enable_testing()

# Add test that pipes XML output to TDD Guard reporter
add_test(
  NAME my_tests_tdd_guard
  COMMAND bash -c "$<TARGET_FILE:my_tests> --reporter xml 2>&1 | tdd-guard-catch2 --project-root ${CMAKE_SOURCE_DIR}"
)

# Optional: Set up regular test without TDD Guard for CI
add_test(
  NAME my_tests_regular  
  COMMAND my_tests
)
```

#### Makefile Integration

**Optional:** Add to your `Makefile` for convenience:

```makefile
.PHONY: test test-tdd

test:
	./my_tests --reporter xml 2>&1 | tdd-guard-catch2 --project-root $(PWD)

test-tdd:
	tdd-guard on && $(MAKE) test

test-ci:
	./my_tests  # Regular test run for CI
```

## How It Works

The reporter acts as a filter that:

1. Reads Catch2 XML output from stdin
2. Passes the output through to stdout unchanged (passthrough mode)
3. Parses XML test results and transforms them to TDD Guard format
4. Captures compilation errors from stderr
5. Saves results to `.claude/tdd-guard/data/test.json`

This design allows it to be inserted into existing test pipelines without disrupting output.

## Catch2 XML Format Support

The reporter supports the standard Catch2 XML output format including:

- Test cases with pass/fail status
- Test groups and sections
- Assertion failures with original and expanded expressions
- Exceptions and error messages
- File and line number information
- Compilation error detection from stderr

## Command Line Options

```bash
tdd-guard-catch2 [OPTIONS]

OPTIONS:
  --project-root <path>    Project root directory (absolute path)
  --help, -h              Show help message
  --version, -v           Show version information
```

## More Information

- Test results are saved to `.claude/tdd-guard/data/test.json`
- See [TDD Guard documentation](https://github.com/nizos/tdd-guard) for complete setup
- Compatible with all Catch2 versions that support XML reporter

## License

MIT