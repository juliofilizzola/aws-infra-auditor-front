import { describe, expect, it } from 'vitest'
import type { Finding } from '@/api/types'
import { filterFindings, filterOptions, sortBySeverity, type FindingFilter } from '@/lib/findings'

const f = (o: Partial<Finding>): Finding => ({
  rule_id: 'R1',
  severity: 'LOW',
  service: 's3',
  region: 'us-east-1',
  resource_id: 'a',
  message: 'm',
  ...o,
})
const none: FindingFilter = { severities: [], service: '', region: '', text: '' }

const list = [
  f({ severity: 'HIGH', service: 'ec2', region: 'sa-east-1', resource_id: 'i-1' }),
  f({ severity: 'LOW', service: 's3', resource_id: 'Bucket-X', message: 'Public ACL' }),
  f({ severity: 'CRITICAL', service: 'ec2', resource_id: 'i-0', rule_id: 'EC2_OPEN' }),
]

describe('filterFindings', () => {
  it('filtro vazio devolve tudo', () => {
    expect(filterFindings(list, none)).toHaveLength(3)
  })
  it('filtra só por HIGH', () => {
    expect(filterFindings(list, { ...none, severities: ['HIGH'] })).toEqual([list[0]])
  })
  it('combina serviço e região', () => {
    expect(filterFindings(list, { ...none, service: 'ec2', region: 'sa-east-1' })).toEqual([list[0]])
  })
  it('texto casa resource_id, message e rule_id sem diferenciar maiúsculas', () => {
    expect(filterFindings(list, { ...none, text: 'bucket-x' })).toEqual([list[1]])
    expect(filterFindings(list, { ...none, text: 'PUBLIC acl' })).toEqual([list[1]])
    expect(filterFindings(list, { ...none, text: 'ec2_open' })).toEqual([list[2]])
  })
})

describe('sortBySeverity', () => {
  it('CRITICAL primeiro, depois resource_id, sem alterar o original', () => {
    const input = [
      f({ severity: 'LOW', resource_id: 'a' }),
      f({ severity: 'HIGH', resource_id: 'z' }),
      f({ severity: 'HIGH', resource_id: 'b' }),
      f({ severity: 'CRITICAL', resource_id: 'c' }),
    ]
    const copy = [...input]
    expect(sortBySeverity(input).map((x) => x.resource_id)).toEqual(['c', 'b', 'z', 'a'])
    expect(input).toEqual(copy)
  })
})

describe('filterOptions', () => {
  it('devolve serviços e regiões únicos e ordenados', () => {
    expect(filterOptions(list)).toEqual({
      services: ['ec2', 's3'],
      regions: ['sa-east-1', 'us-east-1'],
    })
  })
})
