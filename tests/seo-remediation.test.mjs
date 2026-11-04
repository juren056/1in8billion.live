import test from 'node:test';import{checks}from'./v2-contract.mjs';
test('v2 seo-remediation: breadcrumbs',checks.breadcrumbs);
test('v2 seo-remediation: sitemap',checks.sitemap);
test('v2 seo-remediation: home',checks.home);
