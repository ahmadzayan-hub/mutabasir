import {test, expect} from '@playwright/test';

test('local reviewed fixture prints only while its review is current', async ({page}) => {
  await page.goto('/sign-up');
  await page.getByLabel('Full name', {exact:true}).fill('Synthetic Publisher');
  await page.getByLabel('Email', {exact:true}).fill('publisher@example.invalid');
  await page.getByLabel('Password', {exact:true}).fill('Synthetic-only-911!');
  await page.getByRole('button', {name:/create account|sign up/i}).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto('/new');
  await page.getByLabel('Project name', {exact:true}).fill('Synthetic reviewed fixture');
  await page.getByRole('button', {name:'Create project',exact:true}).click();
  await expect(page).toHaveURL(/\/projects\/[^/]+$/);
  const pathname = new URL(page.url()).pathname;
  const id = pathname.split('/').at(-1)!;
  const key = 'mutabasir.pipeline.v1.' + id;
  const time = '2026-12-20T13:00:00Z';
  const marker = 'Synthetic reviewed executive statement';
  const claim = {id:'claim',project_id:id,document_id:'doc',origin:'llm',fact_type:'open_risk',citation_quote:'Fixture rate 0.5%.',payload_json:{rate:0.5},confidence:'HIGH',citation_page:1,created_at:time,user_verified:true,review_key:''};
  claim.review_key = JSON.stringify([id,'doc',claim.fact_type,claim.payload_json,claim.citation_quote]);
  const brief = {id:'brief',project_id:id,text_en:marker,text_ar:'مثال اصطناعي',audience:'director',created_at:time,evidence_key:JSON.stringify([[claim.review_key],marker,'مثال اصطناعي'])};
  const fixture = {documents:[{id:'doc',project_id:id}], facts:[claim], evidence:[], briefs:[brief], snapshots:[{id:'snapshot',project_id:id,published:true,brief_id:'brief',created_at:time,quality:{has_documents:true,has_facts:true,has_brief:true,score:3}}]};
  await page.evaluate(({key,fixture}) => localStorage.setItem(key,JSON.stringify(fixture)),{key,fixture});
  await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.qaPrinted = 'yes'; }; });
  await page.goto(pathname + '/published?print=1');
  await expect(page.getByText(marker,{exact:true})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-qa-printed','yes');
  const revoked = {...fixture,facts:[{...claim,user_verified:false}]};
  await page.evaluate(({key,revoked}) => localStorage.setItem(key,JSON.stringify(revoked)),{key,revoked});
  await page.clock.install();
  await page.reload();
  await expect(page.getByText(/No current published copy/)).toBeVisible();
  // Advance past the viewer’s 600 ms delayed print action before checking.
  await page.clock.runFor(750);
  await expect(page.getByText(marker,{exact:true})).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-qa-printed','yes');
});
