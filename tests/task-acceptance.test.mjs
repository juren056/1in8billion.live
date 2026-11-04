import test from 'node:test';import{checks}from'./v2-contract.mjs';
test('v2 task-acceptance: inventory',checks.inventory);
test('v2 task-acceptance: isolation',checks.isolation);
