#!/usr/bin/env node

import { XMLParser } from './xmlParser'
import { Transformer } from './transformer'
import { Storage } from './storage'
import { 
  validateProjectRoot, 
  extractXMLContent, 
  extractCompilationErrors, 
  readStdinSync 
} from './utils'
import { CliOptions } from './types'

class CLI {
  private parser = new XMLParser()
  private transformer = new Transformer()

  async run(): Promise<void> {
    try {
      const options = this.parseArgs()
      
      if (options.help) {
        this.showHelp()
        return
      }

      if (options.version) {
        this.showVersion()
        return
      }

      const projectRoot = validateProjectRoot(options.projectRoot)
      const input = await readStdinSync()

      // Output the original input for passthrough
      process.stdout.write(input)

      await this.processInput(input, projectRoot)
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error)
      process.exit(1)
    }
  }

  private parseArgs(): CliOptions {
    const options: CliOptions = {}
    const args = process.argv.slice(2)

    for (let i = 0; i < args.length; i++) {
      const arg = args[i]
      
      switch (arg) {
        case '--project-root':
          if (i + 1 >= args.length) {
            throw new Error('--project-root requires a value')
          }
          options.projectRoot = args[++i]
          break
          
        case '--help':
        case '-h':
          options.help = true
          break
          
        case '--version':
        case '-v':
          options.version = true
          break
          
        default:
          throw new Error(`Unknown option: ${arg}`)
      }
    }

    return options
  }

  private async processInput(input: string, projectRoot: string): Promise<void> {
    // Extract XML content from the mixed input
    const xmlContent = extractXMLContent(input)
    
    // Extract compilation errors
    const compilationErrors = extractCompilationErrors(input)

    // Parse XML to get test results
    const tests = await this.parser.parseXML(xmlContent)

    // Transform to TDD Guard format
    const result = this.transformer.transform(tests, compilationErrors)

    // Save results
    const storage = new Storage(projectRoot)
    storage.save(result)
  }

  private showHelp(): void {
    const packageJson = require('../package.json')
    console.log(`${packageJson.name} v${packageJson.version}`)
    console.log()
    console.log('Catch2 C++ test reporter for TDD Guard')
    console.log()
    console.log('USAGE:')
    console.log('  ./my_tests --reporter xml 2>&1 | tdd-guard-catch2 [OPTIONS]')
    console.log()
    console.log('OPTIONS:')
    console.log('  --project-root <path>    Project root directory (absolute path)')
    console.log('  --help, -h              Show this help message')
    console.log('  --version, -v           Show version information')
    console.log()
    console.log('EXAMPLES:')
    console.log('  # Basic usage')
    console.log('  ./my_tests --reporter xml 2>&1 | tdd-guard-catch2')
    console.log()
    console.log('  # With project root')
    console.log('  ./my_tests --reporter xml 2>&1 | tdd-guard-catch2 --project-root /path/to/project')
    console.log()
    console.log('  # CMake integration')
    console.log('  add_test(NAME my_tests COMMAND bash -c "./my_tests --reporter xml 2>&1 | tdd-guard-catch2 --project-root ${CMAKE_SOURCE_DIR}")')
  }

  private showVersion(): void {
    const packageJson = require('../package.json')
    console.log(packageJson.version)
  }
}

// Run CLI if this is the main module
if (require.main === module) {
  const cli = new CLI()
  cli.run().catch((error) => {
    console.error('Unexpected error:', error)
    process.exit(1)
  })
}