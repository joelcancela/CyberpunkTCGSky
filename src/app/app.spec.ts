import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        cards: [
          {
            id: 'owned-01',
            name: 'Afterlight',
            subname: 'Runner',
            displayName: 'Afterlight: Runner',
            slug: 'afterlight-runner',
            rulesText: 'A fictional test description.',
            officialRulesText: 'A fictional test description.',
            printedRulesText: 'A fictional test description.',
            flavorText: null,
            language: 'en',
            set: { code: 'welcometonightcityretail', name: 'Welcome to Night City — Retail' },
            rarity: 'Preview',
            imagePath: './card-database/images/owned.webp',
            color: 'Red',
            cardType: 'Unit',
            classifications: [],
            keywords: [],
            cost: 1,
            power: 2,
            ram: 1,
            artist: null,
            printNumber: '010',
            owned: true,
          },
          {
            id: 'missing-01',
            name: 'Elsewhere',
            subname: null,
            displayName: 'Elsewhere',
            slug: 'elsewhere',
            rulesText: 'A different description. {Attack} {Call} {Defeated} {Play} {Adrenaline} {Blocker} {Go Solo} {Quick} {Unknown}',
            officialRulesText: 'A different description.',
            printedRulesText: 'A different description.',
            flavorText: null,
            language: 'en',
            set: { code: 'welcometonightcityretail', name: 'Welcome to Night City — Retail' },
            rarity: 'Preview',
            imagePath: './card-database/images/missing.webp',
            color: 'Blue',
            cardType: 'Unit',
            classifications: [],
            keywords: [],
            cost: 2,
            power: 3,
            ram: 1,
            artist: null,
            printNumber: '002',
            owned: false,
          },
          {
            id: 'starter-01',
            name: 'Starter',
            subname: 'Deck',
            displayName: 'Starter: Deck',
            slug: 'starter-deck',
            rulesText: 'A starter deck description.',
            officialRulesText: 'A starter deck description.',
            printedRulesText: 'A starter deck description.',
            flavorText: null,
            language: 'en',
            set: { code: 'embracingpowerretailstarterdeck', name: 'Embracing Power — Retail Starter Deck' },
            rarity: 'Preview',
            imagePath: './card-database/images/starter.webp',
            color: 'Yellow',
            cardType: 'Unit',
            classifications: [],
            keywords: [],
            cost: 3,
            power: 4,
            ram: 2,
            artist: null,
            printNumber: '001',
            owned: true,
          },
        ],
      }),
    }));
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders the brand without a hero or footer', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.hero')).toBeNull();
    expect(compiled.querySelector('.topbar h1')?.textContent).toContain('CYBERPUNK TCG SKY');
    expect(compiled.querySelector('footer')).toBeNull();
    expect(compiled.querySelector('input[type="file"]')).toBeNull();
    expect(compiled.querySelector('.dialog-backdrop')).toBeNull();
    expect(compiled.querySelector('.quantity-controls')).toBeNull();
    expect(compiled.querySelectorAll('button')).toHaveLength(0);
  });

  it('filters cards by the search query', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;

    search.value = 'fictional test description';
    search.dispatchEvent(new Event('input'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(1);
    });
  });

  it('renders supported rule keywords as Neuromancer triggers and effects', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.card-rules p')?.textContent).toContain('{Unknown}');
    });

    const rules = fixture.nativeElement.querySelector('.collection-card .card-rules p') as HTMLElement;
    expect([...rules.querySelectorAll('span')].map((span) => [span.textContent, span.className])).toEqual([
      ['ATTACK', 'nmc-trigger nmc-trigger--green'],
      ['CALL', 'nmc-trigger nmc-trigger--yellow'],
      ['DEFEATED', 'nmc-trigger nmc-trigger--red'],
      ['PLAY', 'nmc-trigger nmc-trigger--yellow'],
      ['ADRENALINE', 'nmc-effect nmc-effect--yellow'],
      ['BLOCKER', 'nmc-effect nmc-effect--pink'],
      ['GO SOLO', 'nmc-effect nmc-effect--yellow'],
      ['QUICK', 'nmc-effect nmc-effect--pink'],
    ]);
    expect(rules.textContent).toContain('{Unknown}');
  });

  it('paginates cards and resets to the first page when searching', async () => {
    const cards = Array.from({ length: 25 }, (_, index) => ({
      id: `page-${index + 1}`,
      name: `Page ${String(index + 1).padStart(2, '0')}`,
      subname: null,
      displayName: `Page ${String(index + 1).padStart(2, '0')}`,
      slug: `page-${index + 1}`,
      rulesText: null,
      officialRulesText: null,
      printedRulesText: null,
      flavorText: null,
      language: 'en',
      set: { code: 'test', name: 'Test set' },
      rarity: 'Common',
      imagePath: './card-database/images/test.webp',
      color: 'Red',
      cardType: 'Unit',
      classifications: [],
      keywords: [],
      cost: null,
      power: null,
      ram: null,
      artist: null,
      printNumber: String(index + 1).padStart(3, '0'),
      owned: false,
    }));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ cards }),
    }));

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(24);
    });

    const nextButton = fixture.nativeElement.querySelector('.pagination-controls button:last-child') as HTMLButtonElement;
    nextButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.collection-card h3')?.textContent).toContain('Page 25');

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Page 01';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.collection-card h3')?.textContent).toContain('Page 01');
    expect(fixture.nativeElement.querySelector('.pagination-controls')).toBeNull();
  });

  it('sorts sets in collection order by card number and filters by ownership', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(3);
    });

    const cards = fixture.nativeElement.querySelectorAll('.collection-card');
    expect(cards[0].querySelector('h3')?.textContent).toContain('Elsewhere');
    expect(cards[1].querySelector('h3')?.textContent).toContain('Afterlight');
    expect(cards[2].querySelector('h3')?.textContent).toContain('Starter: Deck');
    expect(cards[0].classList.contains('nmc-card')).toBe(true);
    expect(cards[0].querySelector('.nmc-card__media')).not.toBeNull();
    expect(cards[0].querySelector('.nmc-chip')?.textContent?.trim()).toBe('Unit');
    expect(cards[0].querySelector('.card-type-chip')?.classList.contains('card-type-chip--blue')).toBe(true);
    const sort = fixture.nativeElement.querySelector('select[aria-label="Sort collection"]') as HTMLSelectElement;
    expect(sort.value).toBe('cardNumber');

    const ownership = fixture.nativeElement.querySelector('select[aria-label="Filter by ownership"]') as HTMLSelectElement;
    ownership.value = 'owned';
    ownership.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.collection-card h3')?.textContent).toContain('Afterlight');

    ownership.value = 'not-owned';
    ownership.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.collection-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.collection-card h3')?.textContent).toContain('Elsewhere');
  });
});
