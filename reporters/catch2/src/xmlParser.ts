import { parseString } from 'xml2js'
import { promisify } from 'util'
import {
  Catch2XML,
  Catch2TestCase,
  Catch2Group,
  Catch2Section,
  Catch2Expression,
  Catch2Exception,
  Catch2Failure,
  Test,
  TestError
} from './types'

const parseStringAsync = promisify(parseString)

export class XMLParser {
  async parseXML(xmlContent: string): Promise<Test[]> {
    if (!xmlContent.trim()) {
      return []
    }

    try {
      const result = await parseStringAsync(xmlContent) as Catch2XML

      return this.extractTests(result)
    } catch (error) {
      console.error('Failed to parse XML:', error)
      return []
    }
  }

  private extractTests(xml: Catch2XML): Test[] {
    const tests: Test[] = []

    // Handle Catch2 v3 format
    if (xml.Catch2TestRun) {
      // Handle tests directly under Catch2TestRun
      if (xml.Catch2TestRun.TestCase) {
        for (const testCase of xml.Catch2TestRun.TestCase) {
          const parsedTests = this.parseTestCaseV3(testCase)
          tests.push(...parsedTests)
        }
      }

      // Handle tests within groups
      if (xml.Catch2TestRun.Group) {
        for (const group of xml.Catch2TestRun.Group) {
          if (group.TestCase) {
            for (const testCase of group.TestCase) {
              const parsedTests = this.parseTestCaseV3(testCase, group.$.name)
              tests.push(...parsedTests)
            }
          }
        }
      }
    }
    // Handle Catch2 v2 format (legacy)
    else if (xml.Catch) {
      // Handle tests directly under Catch
      if (xml.Catch.TestCase) {
        for (const testCase of xml.Catch.TestCase) {
          tests.push(this.parseTestCase(testCase))
        }
      }

      // Handle tests within groups
      if (xml.Catch.Group) {
        for (const group of xml.Catch.Group) {
          if (group.TestCase) {
            for (const testCase of group.TestCase) {
              tests.push(this.parseTestCase(testCase, group.$.name))
            }
          }
        }
      }
    }

    return tests
  }

  private parseTestCase(testCase: Catch2TestCase, groupName?: string): Test {
    const testName = testCase.$.name
    const className = groupName || 'DefaultGroup'
    const fullName = `${className}/${testName}`

    // Determine if test passed
    const overallResult = testCase.OverallResult?.[0]
    const success = overallResult?.$.success === 'true'

    const test: Test = {
      name: testName,
      fullName,
      state: success ? 'passed' : 'failed',
    }

    // Collect errors if test failed
    if (!success) {
      const errors = this.extractTestErrors(testCase)
      if (errors.length > 0) {
        test.errors = errors
      }
    }

    return test
  }

  private parseTestCaseV3(testCase: Catch2TestCase, groupName?: string): Test[] {
    const tests: Test[] = []
    const testName = testCase.$.name
    const tags = testCase.$.tags || ''
    const className = groupName || this.extractClassFromTags(tags) || 'Tests'
    
    // Check if the TestCase itself failed (OverallResult)
    const overallResult = testCase.OverallResult?.[0]
    const testCaseSuccess = overallResult?.$.success !== 'false'
    
    // If there are sections, create a test for each leaf section path
    if (testCase.Section && testCase.Section.length > 0) {
      for (const section of testCase.Section) {
        const sectionTests = this.parseSectionV3(section, testName, className, [])
        tests.push(...sectionTests)
      }
    } 
    // If no sections but has direct expressions/failures, create single test
    else {
      const hasDirectFailure = testCase.Expression?.some(expr => expr.$.success === 'false') ||
                              (testCase.Exception?.length ?? 0) > 0 ||
                              (testCase.Failure?.length ?? 0) > 0

      const test: Test = {
        name: testName,
        fullName: `${className}/${testName}`,
        state: !hasDirectFailure && testCaseSuccess ? 'passed' : 'failed',
      }

      if (hasDirectFailure || !testCaseSuccess) {
        const errors = this.extractTestErrors(testCase)
        if (errors.length > 0) {
          test.errors = errors
        }
      }

      tests.push(test)
    }

    return tests
  }

  private parseSectionV3(section: Catch2Section, testName: string, className: string, parentSections: string[]): Test[] {
    const tests: Test[] = []
    const currentPath = [...parentSections, section.$.name]
    
    // Check if this section has failures
    const overallResults = section.OverallResults?.[0]
    const failures = parseInt(overallResults?.$.failures || '0')
    const hasFailure = failures > 0 ||
                      section.Expression?.some(expr => expr.$.success === 'false') ||
                      (section.Exception?.length ?? 0) > 0 ||
                      (section.Failure?.length ?? 0) > 0

    // If this section has nested sections, recurse
    if (section.Section && section.Section.length > 0) {
      for (const nestedSection of section.Section) {
        const nestedTests = this.parseSectionV3(nestedSection, testName, className, currentPath)
        tests.push(...nestedTests)
      }
    } 
    // This is a leaf section - create a test entry
    else {
      const sectionPath = currentPath.join(' > ')
      const test: Test = {
        name: `${testName}: ${sectionPath}`,
        fullName: `${className}/${testName}/${sectionPath}`,
        state: hasFailure ? 'failed' : 'passed',
      }

      if (hasFailure) {
        const errors = this.extractSectionErrors(section)
        if (errors.length > 0) {
          test.errors = errors
        }
      }

      tests.push(test)
    }

    return tests
  }

  private extractClassFromTags(tags: string): string | null {
    // Extract class name from tags like "[PgnParser]" 
    const match = tags.match(/\[([^\]]+)\]/)
    return match ? match[1] : null
  }

  private extractTestErrors(testCase: Catch2TestCase): TestError[] {
    const errors: TestError[] = []

    // Extract from failed expressions
    if (testCase.Expression) {
      for (const expr of testCase.Expression) {
        if (expr.$.success === 'false') {
          const message = this.formatExpressionError(expr)
          errors.push({ message })
        }
      }
    }

    // Extract from exceptions
    if (testCase.Exception) {
      for (const exception of testCase.Exception) {
        const message = this.formatException(exception)
        errors.push({ message })
      }
    }

    // Extract from failures
    if (testCase.Failure) {
      for (const failure of testCase.Failure) {
        const message = this.formatFailure(failure)
        errors.push({ message })
      }
    }

    // Extract from sections
    if (testCase.Section) {
      for (const section of testCase.Section) {
        const sectionErrors = this.extractSectionErrors(section)
        errors.push(...sectionErrors)
      }
    }

    return errors
  }

  private extractSectionErrors(section: any): TestError[] {
    const errors: TestError[] = []

    if (section.Expression) {
      for (const expr of section.Expression) {
        if (expr.$.success === 'false') {
          const message = this.formatExpressionError(expr)
          errors.push({ message })
        }
      }
    }

    if (section.Exception) {
      for (const exception of section.Exception) {
        const message = this.formatException(exception)
        errors.push({ message })
      }
    }

    if (section.Failure) {
      for (const failure of section.Failure) {
        const message = this.formatFailure(failure)
        errors.push({ message })
      }
    }

    return errors
  }

  private formatExpressionError(expr: Catch2Expression): string {
    const parts: string[] = []

    if (expr.Original?.[0]) {
      parts.push(`Original: ${expr.Original[0]}`)
    }

    if (expr.Expanded?.[0]) {
      parts.push(`Expanded: ${expr.Expanded[0]}`)
    }

    if (expr.$?.filename && expr.$?.line) {
      parts.push(`at ${expr.$.filename}:${expr.$.line}`)
    }

    return parts.length > 0 ? parts.join(' | ') : 'Assertion failed'
  }

  private formatException(exception: Catch2Exception): string {
    const message = exception._ || 'Exception occurred'
    if (exception.$?.filename && exception.$?.line) {
      return `${message} at ${exception.$.filename}:${exception.$.line}`
    }
    return message
  }

  private formatFailure(failure: Catch2Failure): string {
    const message = failure._ || 'Test failed'
    if (failure.$?.filename && failure.$?.line) {
      return `${message} at ${failure.$.filename}:${failure.$.line}`
    }
    return message
  }
}