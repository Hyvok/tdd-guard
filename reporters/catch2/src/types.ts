// TDD Guard schema types
export interface TestError {
  message: string
}

export interface Test {
  name: string
  fullName: string
  state: 'passed' | 'failed'
  errors?: TestError[]
}

export interface TestModule {
  moduleId: string
  tests: Test[]
}

export interface TestResult {
  testModules: TestModule[]
  reason: string
}

// Catch2 v3 XML parsing types
export interface Catch2TestCase {
  $: {
    name: string
    tags?: string
    filename?: string
    line?: string
  }
  Section?: Catch2Section[]
  Expression?: Catch2Expression[]
  Exception?: Catch2Exception[]
  Failure?: Catch2Failure[]
  OverallResult?: Array<{
    $: {
      success: 'true' | 'false'
      skips?: string
    }
  }>
}

export interface Catch2Section {
  $: {
    name: string
    filename?: string
    line?: string
  }
  Section?: Catch2Section[]
  Expression?: Catch2Expression[]
  Exception?: Catch2Exception[]
  Failure?: Catch2Failure[]
  OverallResults?: Array<{
    $: {
      successes: string
      failures: string
      expectedFailures: string
      skipped?: string
    }
  }>
}

export interface Catch2Expression {
  $: {
    success: 'true' | 'false'
    type?: string
    filename?: string
    line?: string
  }
  Original?: string[]
  Expanded?: string[]
  Exception?: Catch2Exception[]
}

export interface Catch2Exception {
  $?: {
    filename?: string
    line?: string
  }
  _?: string
}

export interface Catch2Failure {
  $?: {
    filename?: string
    line?: string
  }
  _?: string
}

export interface Catch2Group {
  $: {
    name: string
  }
  TestCase: Catch2TestCase[]
}

// Support both Catch2 v2 and v3 formats
export interface Catch2XML {
  Catch?: {
    $?: {
      name?: string
    }
    Group?: Catch2Group[]
    TestCase?: Catch2TestCase[]
  }
  Catch2TestRun?: {
    $?: {
      name?: string
      'rng-seed'?: string
      'xml-format-version'?: string
      'catch2-version'?: string
    }
    TestCase?: Catch2TestCase[]
    Group?: Catch2Group[]
  }
}

// CLI options
export interface CliOptions {
  projectRoot?: string
  help?: boolean
  version?: boolean
}