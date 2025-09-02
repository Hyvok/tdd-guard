import { Test, TestModule, TestResult } from './types'

export class Transformer {
  transform(tests: Test[], compilationErrors: string[] = []): TestResult {
    const modules = new Map<string, Test[]>()
    let hasFailures = false

    // Group tests by module (extracted from fullName)
    for (const test of tests) {
      const moduleId = this.extractModuleId(test.fullName)
      
      if (!modules.has(moduleId)) {
        modules.set(moduleId, [])
      }
      
      modules.get(moduleId)!.push(test)
      
      if (test.state === 'failed') {
        hasFailures = true
      }
    }

    // Handle compilation errors by creating a synthetic module
    if (compilationErrors.length > 0) {
      const compilationTest: Test = {
        name: 'Compilation',
        fullName: 'Compilation/Compilation',
        state: 'failed',
        errors: compilationErrors.map(error => ({ message: error }))
      }
      
      modules.set('Compilation', [compilationTest])
      hasFailures = true
    }

    // Convert to TestModule array
    const testModules: TestModule[] = Array.from(modules.entries()).map(([moduleId, moduleTests]) => ({
      moduleId,
      tests: moduleTests
    }))

    // Sort modules for consistent output
    testModules.sort((a, b) => a.moduleId.localeCompare(b.moduleId))

    // Sort tests within each module
    for (const module of testModules) {
      module.tests.sort((a, b) => a.name.localeCompare(b.name))
    }

    return {
      testModules,
      reason: hasFailures ? 'failed' : 'passed'
    }
  }

  private extractModuleId(fullName: string): string {
    // Extract module from fullName like "MyClass/testMethod" -> "MyClass"
    const parts = fullName.split('/')
    if (parts.length > 1) {
      return parts[0]
    }
    
    // Fallback to a default module name
    return 'Tests'
  }
}