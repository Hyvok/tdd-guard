import { describe, it, expect } from 'vitest'
import { Transformer } from './transformer'
import { Test } from './types'

const transformer = new Transformer()

describe('Transformer', () => {
  describe('transform', () => {
    it('should transform empty test list', () => {
      const result = transformer.transform([])
      
      expect(result).toEqual({
        testModules: [],
        reason: 'passed'
      })
    })

    it('should transform single passing test', () => {
      const tests: Test[] = [
        {
          name: 'simple test',
          fullName: 'MyTests/simple test',
          state: 'passed'
        }
      ]

      const result = transformer.transform(tests)
      
      expect(result).toEqual({
        testModules: [
          {
            moduleId: 'MyTests',
            tests: [
              {
                name: 'simple test',
                fullName: 'MyTests/simple test',
                state: 'passed'
              }
            ]
          }
        ],
        reason: 'passed'
      })
    })

    it('should transform single failing test', () => {
      const tests: Test[] = [
        {
          name: 'failing test',
          fullName: 'MyTests/failing test',
          state: 'failed',
          errors: [{ message: 'Assertion failed' }]
        }
      ]

      const result = transformer.transform(tests)
      
      expect(result).toEqual({
        testModules: [
          {
            moduleId: 'MyTests',
            tests: [
              {
                name: 'failing test',
                fullName: 'MyTests/failing test',
                state: 'failed',
                errors: [{ message: 'Assertion failed' }]
              }
            ]
          }
        ],
        reason: 'failed'
      })
    })

    it('should group tests by module', () => {
      const tests: Test[] = [
        {
          name: 'test1',
          fullName: 'ModuleA/test1',
          state: 'passed'
        },
        {
          name: 'test2',
          fullName: 'ModuleB/test2',
          state: 'passed'
        },
        {
          name: 'test3',
          fullName: 'ModuleA/test3',
          state: 'failed',
          errors: [{ message: 'Failed' }]
        }
      ]

      const result = transformer.transform(tests)
      
      expect(result.testModules).toHaveLength(2)
      expect(result.testModules[0].moduleId).toBe('ModuleA')
      expect(result.testModules[0].tests).toHaveLength(2)
      expect(result.testModules[1].moduleId).toBe('ModuleB')
      expect(result.testModules[1].tests).toHaveLength(1)
      expect(result.reason).toBe('failed')
    })

    it('should handle compilation errors', () => {
      const tests: Test[] = []
      const compilationErrors = [
        'error: undeclared identifier \'foo\'',
        'fatal error: could not build module \'bar\''
      ]

      const result = transformer.transform(tests, compilationErrors)
      
      expect(result).toEqual({
        testModules: [
          {
            moduleId: 'Compilation',
            tests: [
              {
                name: 'Compilation',
                fullName: 'Compilation/Compilation',
                state: 'failed',
                errors: [
                  { message: 'error: undeclared identifier \'foo\'' },
                  { message: 'fatal error: could not build module \'bar\'' }
                ]
              }
            ]
          }
        ],
        reason: 'failed'
      })
    })

    it('should sort modules and tests alphabetically', () => {
      const tests: Test[] = [
        { name: 'ztest', fullName: 'ZModule/ztest', state: 'passed' },
        { name: 'btest', fullName: 'AModule/btest', state: 'passed' },
        { name: 'atest', fullName: 'ZModule/atest', state: 'passed' },
        { name: 'ctest', fullName: 'AModule/ctest', state: 'passed' }
      ]

      const result = transformer.transform(tests)
      
      expect(result.testModules[0].moduleId).toBe('AModule')
      expect(result.testModules[1].moduleId).toBe('ZModule')
      expect(result.testModules[0].tests[0].name).toBe('btest')
      expect(result.testModules[0].tests[1].name).toBe('ctest')
      expect(result.testModules[1].tests[0].name).toBe('atest')
      expect(result.testModules[1].tests[1].name).toBe('ztest')
    })

    it('should handle tests without module in fullName', () => {
      const tests: Test[] = [
        {
          name: 'simple test',
          fullName: 'simple test',
          state: 'passed'
        }
      ]

      const result = transformer.transform(tests)
      
      expect(result.testModules[0].moduleId).toBe('Tests')
      expect(result.testModules[0].tests[0].fullName).toBe('simple test')
    })
  })
})