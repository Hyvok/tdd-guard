import { readFileSync, existsSync, mkdirSync } from 'fs'
import { join, isAbsolute, dirname } from 'path'

export function validateProjectRoot(projectRoot?: string): string {
  if (!projectRoot) {
    return process.cwd()
  }

  if (!isAbsolute(projectRoot)) {
    throw new Error('Project root must be an absolute path')
  }

  const cwd = process.cwd()
  if (!cwd.startsWith(projectRoot)) {
    throw new Error('Current directory must be within project root')
  }

  return projectRoot
}

export function getDataDirectory(projectRoot: string): string {
  return join(projectRoot, '.claude', 'tdd-guard', 'data')
}

export function ensureDirectoryExists(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true })
  }
}

export function extractXMLContent(input: string): string {
  // Look for XML content - support both Catch2 v2 and v3
  const xmlStart = input.indexOf('<?xml')
  
  // Try Catch2 v3 format first (Catch2TestRun)
  let xmlEnd = input.lastIndexOf('</Catch2TestRun>')
  if (xmlEnd !== -1) {
    if (xmlStart !== -1) {
      return input.substring(xmlStart, xmlEnd + 16) // 16 = '</Catch2TestRun>'.length
    }
    // No XML header, look for opening tag
    const catchStart = input.indexOf('<Catch2TestRun')
    if (catchStart !== -1) {
      return input.substring(catchStart, xmlEnd + 16)
    }
  }
  
  // Try Catch2 v2 format (Catch)
  xmlEnd = input.lastIndexOf('</Catch>')
  if (xmlEnd !== -1) {
    if (xmlStart !== -1) {
      return input.substring(xmlStart, xmlEnd + 8) // 8 = '</Catch>'.length
    }
    // No XML header, look for opening tag
    const catchStart = input.indexOf('<Catch')
    if (catchStart !== -1) {
      return input.substring(catchStart, xmlEnd + 8)
    }
  }
  
  return ''
}

export function extractCompilationErrors(input: string): string[] {
  const errors: string[] = []
  const lines = input.split('\n')
  
  for (const line of lines) {
    // Common C++ compilation error patterns
    if (
      line.includes('error:') ||
      line.includes('Error:') ||
      line.includes('ERROR:') ||
      line.includes('fatal error:') ||
      line.includes('compilation terminated')
    ) {
      errors.push(line.trim())
    }
  }

  return errors
}

export function hasCompilationErrors(input: string): boolean {
  return extractCompilationErrors(input).length > 0
}

export function readStdinSync(): Promise<string> {
  return new Promise((resolve) => {
    let data = ''
    process.stdin.setEncoding('utf8')
    
    process.stdin.on('data', (chunk) => {
      data += chunk
    })
    
    process.stdin.on('end', () => {
      resolve(data)
    })
  })
}