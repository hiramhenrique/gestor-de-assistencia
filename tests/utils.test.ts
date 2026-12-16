import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDate } from '../src/utils/dates.ts';
import { nextId, repairDuplicateIds } from '../src/utils/ids.ts';
import { mergeRecords, stableStringify } from '../src/lib/records.ts';
import { formatMoneyInput, parseMoney } from '../src/utils/money.ts';

test('parseMoney entende os formatos usados no sistema', () => {
  const cases: [string | number | undefined, number | null][] = [
    ['45,90', 45.9], ['150.5', 150.5], ['150.00', 150], ['1.500', 1500], ['1.200,50', 1200.5],
    ['R$ 300,00', 300], ['R$ 1.000.000,00', 1000000], ['0.500', 0.5], [150.5, 150.5],
    ['45,', 45], ['0', 0], ['', null], ['abc', null], [undefined, null],
  ];
  for (const [input, expected] of cases) assert.equal(parseMoney(input), expected, String(input));
});

test('salvar um pagamento sem alterar mantém o valor', () => {
  for (const value of [150.5, 0.01, 1505, 1234.56, 1000]) {
    assert.equal(parseMoney(formatMoneyInput(value)), value);
  }
});

test('parseDate lê datas brasileiras e ISO', () => {
  assert.deepEqual(parseDate('16/12/2026 14:30'), new Date(2026, 11, 16, 14, 30));
  assert.deepEqual(parseDate('05/12/2026'), new Date(2026, 11, 5));
  assert.equal(parseDate('2026-12-16T10:00:00.000Z')?.toISOString(), '2026-12-16T10:00:00.000Z');
  assert.equal(parseDate('31/02/2026'), null);
  assert.equal(parseDate('A definir'), null);
});

test('códigos novos não repetem os existentes', () => {
  assert.equal(nextId('CL', [{ id: 'CL-003' }, { id: 'CL-002' }]), 'CL-004');
  assert.equal(nextId('CL', []), 'CL-001');
});

test('repairDuplicateIds separa registros repetidos sem perder nenhum', () => {
  const items = [{ id: 'CL-003', name: 'novo' }, { id: 'CL-003', name: 'antigo' }, { id: 'CL-002', name: 'b' }];
  assert.deepEqual(repairDuplicateIds(items), [
    { id: 'CL-004', name: 'novo' }, { id: 'CL-003', name: 'antigo' }, { id: 'CL-002', name: 'b' },
  ]);
  const ok = [{ id: 'CL-001' }];
  assert.equal(repairDuplicateIds(ok), ok);
});

test('código repetido de O.S. mantém o formato', () => {
  assert.deepEqual(repairDuplicateIds([{ id: 'OS-0004' }, { id: 'OS-0004' }]).map((item) => item.id), ['OS-0005', 'OS-0004']);
});

test('stableStringify ignora a ordem dos campos', () => {
  assert.equal(stableStringify({ b: 1, a: [{ d: 1, c: 2 }] }), stableStringify({ a: [{ c: 2, d: 1 }], b: 1 }));
});

test('mergeRecords soma sem sobrescrever e pode ser repetido', () => {
  const current = [{ id: 'CL-001', name: 'Ana' }];
  const incoming = [{ id: 'CL-002', name: 'Carla' }, { id: 'CL-001', name: 'Bruno' }];
  const merged = mergeRecords(current, incoming);
  assert.deepEqual(merged.map((item) => item.name).sort(), ['Ana', 'Bruno', 'Carla']);
  assert.equal(new Set(merged.map((item) => item.id)).size, 3);
  assert.equal(merged.find((item) => item.id === 'CL-001')?.name, 'Ana');
  assert.equal(mergeRecords(merged, incoming).length, 3);
});
