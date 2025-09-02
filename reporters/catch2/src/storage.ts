import { writeFileSync } from 'fs'
import { join } from 'path'
import { TestResult } from './types'
import { getDataDirectory, ensureDirectoryExists } from './utils'

export class Storage {
  private projectRoot: string

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot
  }

  save(result: TestResult): void {
    const dataDir = getDataDirectory(this.projectRoot)
    ensureDirectoryExists(dataDir)

    const filePath = join(dataDir, 'test.json')
    const jsonContent = JSON.stringify(result, null, 2)
    
    writeFileSync(filePath, jsonContent, 'utf8')
  }
}