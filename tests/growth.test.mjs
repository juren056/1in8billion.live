import test from 'node:test';import{checks}from'./v2-contract.mjs';
test('v2 growth: crawlable',checks.crawlable);
test('v2 growth: redirects',checks.redirects);
