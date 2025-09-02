import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { extractXMLContent, extractCompilationErrors, hasCompilationErrors, validateProjectRoot } from './utils'
import * as path from 'path'

describe('utils', () => {
  describe('extractXMLContent', () => {
    it('should extract XML content with header', () => {
      const input = `
Some output before
<?xml version="1.0" encoding="UTF-8"?>
<Catch name="test">
  <TestCase name="example"/>
</Catch>
Some output after
`
      const result = extractXMLContent(input)
      expect(result).toContain('<?xml version="1.0" encoding="UTF-8"?>')
      expect(result).toContain('<Catch name="test">')
      expect(result).toContain('</Catch>')
      expect(result).not.toContain('Some output before')
      expect(result).not.toContain('Some output after')
    })

    it('should extract XML content without header', () => {
      const input = `
Some output before
<Catch name="test">
  <TestCase name="example"/>
</Catch>
Some output after
`
      const result = extractXMLContent(input)
      expect(result).toContain('<Catch name="test">')
      expect(result).toContain('</Catch>')
      expect(result).not.toContain('Some output before')
      expect(result).not.toContain('Some output after')
    })

    it('should return empty string when no XML found', () => {
      const input = 'No XML content here'
      const result = extractXMLContent(input)
      expect(result).toBe('')
    })

    it('should handle incomplete XML', () => {
      const input = '<Catch name="test">incomplete'
      const result = extractXMLContent(input)
      expect(result).toBe('')
    })
  })

  describe('extractCompilationErrors', () => {
    it('should extract various error formats', () => {
      const input = `
Building project...
test.cpp:10:5: error: undeclared identifier 'foo'
main.cpp:20: Error: missing semicolon
compilation.cpp: ERROR: syntax error
fatal error: file not found
compilation terminated due to errors
Some other output
`
      const errors = extractCompilationErrors(input)
      expect(errors).toHaveLength(5)
      expect(errors).toContain("test.cpp:10:5: error: undeclared identifier 'foo'")
      expect(errors).toContain('main.cpp:20: Error: missing semicolon')
      expect(errors).toContain('compilation.cpp: ERROR: syntax error')
      expect(errors).toContain('fatal error: file not found')
      expect(errors).toContain('compilation terminated due to errors')
    })

    it('should return empty array when no errors', () => {
      const input = 'All tests passed successfully'
      const errors = extractCompilationErrors(input)
      expect(errors).toEqual([])
    })
  })

  describe('hasCompilationErrors', () => {
    it('should return true when errors exist', () => {
      const input = 'test.cpp:10: error: something went wrong'
      expect(hasCompilationErrors(input)).toBe(true)
    })

    it('should return false when no errors exist', () => {
      const input = 'All tests passed'
      expect(hasCompilationErrors(input)).toBe(false)
    })
  })

  describe('validateProjectRoot', () => {
    const originalCwd = process.cwd()

    it('should return current directory when no project root provided', () => {
      const result = validateProjectRoot()
      expect(result).toBe(originalCwd)
    })

    it('should return project root when valid absolute path', () => {
      const projectRoot = originalCwd
      const result = validateProjectRoot(projectRoot)
      expect(result).toBe(projectRoot)
    })

    it('should throw error for relative path', () => {
      expect(() => {
        validateProjectRoot('./relative/path')
      }).toThrow('Project root must be an absolute path')
    })

    it('should throw error when cwd not within project root', () => {
      // Create a path that's definitely not a parent of cwd
      const invalidRoot = path.join(originalCwd, 'nonexistent', 'parent')
      
      expect(() => {
        validateProjectRoot(invalidRoot)
      }).toThrow('Current directory must be within project root')
    })
  })
})