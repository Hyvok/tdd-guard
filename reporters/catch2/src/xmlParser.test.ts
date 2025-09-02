import { describe, it, expect } from 'vitest'
import { XMLParser } from './xmlParser'

const parser = new XMLParser()

describe('XMLParser', () => {
  describe('parseXML', () => {
    it('should parse empty XML', async () => {
      const result = await parser.parseXML('')
      expect(result).toEqual([])
    })

    it('should parse simple passing test', async () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catch name="TestRunner">
  <TestCase name="simple test" className="MyTests">
    <OverallResult success="true" durationInSeconds="0.001"/>
  </TestCase>
</Catch>`

      const result = await parser.parseXML(xml)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'simple test',
        fullName: 'MyTests/simple test',
        state: 'passed'
      })
    })

    it('should parse simple failing test with expression', async () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catch name="TestRunner">
  <TestCase name="failing test" className="MyTests">
    <Expression success="false" type="REQUIRE" filename="test.cpp" line="42">
      <Original>x == 5</Original>
      <Expanded>3 == 5</Expanded>
    </Expression>
    <OverallResult success="false" durationInSeconds="0.002"/>
  </TestCase>
</Catch>`

      const result = await parser.parseXML(xml)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'failing test',
        fullName: 'MyTests/failing test',
        state: 'failed',
        errors: [{
          message: 'Original: x == 5 | Expanded: 3 == 5 | at test.cpp:42'
        }]
      })
    })

    it('should parse test with exception', async () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catch name="TestRunner">
  <TestCase name="exception test" className="MyTests">
    <Exception filename="test.cpp" line="10">std::runtime_error: Something went wrong</Exception>
    <OverallResult success="false" durationInSeconds="0.001"/>
  </TestCase>
</Catch>`

      const result = await parser.parseXML(xml)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'exception test',
        fullName: 'MyTests/exception test',
        state: 'failed',
        errors: [{
          message: 'std::runtime_error: Something went wrong at test.cpp:10'
        }]
      })
    })

    it('should parse tests with groups', async () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catch name="TestRunner">
  <Group name="Math">
    <TestCase name="addition">
      <OverallResult success="true" durationInSeconds="0.001"/>
    </TestCase>
    <TestCase name="subtraction">
      <OverallResult success="false" durationInSeconds="0.002"/>
      <Expression success="false" type="CHECK">
        <Original>result == 2</Original>
        <Expanded>3 == 2</Expanded>
      </Expression>
    </TestCase>
  </Group>
</Catch>`

      const result = await parser.parseXML(xml)
      
      expect(result).toHaveLength(2)
      expect(result[0]).toEqual({
        name: 'addition',
        fullName: 'Math/addition',
        state: 'passed'
      })
      expect(result[1]).toEqual({
        name: 'subtraction',
        fullName: 'Math/subtraction',
        state: 'failed',
        errors: [{
          message: 'Original: result == 2 | Expanded: 3 == 2'
        }]
      })
    })

    it('should handle malformed XML gracefully', async () => {
      const xml = '<invalid>xml</structure>'
      
      const result = await parser.parseXML(xml)
      expect(result).toEqual([])
    })

    it('should parse tests with sections', async () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catch name="TestRunner">
  <TestCase name="sectioned test" className="MyTests">
    <Section name="Setup" filename="test.cpp" line="15">
      <Expression success="false" type="REQUIRE">
        <Original>setup() == true</Original>
        <Expanded>false == true</Expanded>
      </Expression>
    </Section>
    <OverallResult success="false" durationInSeconds="0.003"/>
  </TestCase>
</Catch>`

      const result = await parser.parseXML(xml)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'sectioned test',
        fullName: 'MyTests/sectioned test',
        state: 'failed',
        errors: [{
          message: 'Original: setup() == true | Expanded: false == true'
        }]
      })
    })
  })
})