import { Component, computed, OnInit, signal } from '@angular/core';

const CARD_SET_ORDER = new Map<string, number>([
  ['welcometonightcityretail', 0],
  ['embracingpowerretailstarterdeck', 1],
  ['theheistretailstarterdeck', 2],
  ['edgerunneropens1', 3],
  ['PRM01', 4],
  ['SET-EDGERUNNERS-BURN-BRIGHT', 5],
]);

const CARDS_PER_PAGE = 24;

const RULE_TEXT_CLASS: Record<string, string> = {
  Attack: 'nmc-trigger nmc-trigger--green',
  Call: 'nmc-trigger nmc-trigger--yellow',
  Defeated: 'nmc-trigger nmc-trigger--red',
  Play: 'nmc-trigger nmc-trigger--yellow',
  Adrenaline: 'nmc-effect nmc-effect--yellow',
  Blocker: 'nmc-effect nmc-effect--pink',
  'Go Solo': 'nmc-effect nmc-effect--yellow',
  Quick: 'nmc-effect nmc-effect--pink',
};

interface RuleTextSegment {
  text: string;
  className: string | null;
}

interface CollectionCard {
  id: string;
  name: string;
  subname: string | null;
  displayName: string;
  slug: string;
  rulesText: string | null;
  officialRulesText: string | null;
  printedRulesText: string | null;
  flavorText: string | null;
  language: string;
  set: { code: string; name: string };
  rarity: string;
  imagePath: string;
  color: string;
  cardType: string;
  classifications: string[];
  keywords: string[];
  cost: number | null;
  power: number | null;
  ram: number | null;
  artist: string | null;
  printNumber: string;
  owned: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCollectionCard(value: unknown): value is CollectionCard {
  if (!isRecord(value) || !isRecord(value['set'])) return false;
  const set = value['set'];
  return typeof value['id'] === 'string' &&
    typeof value['name'] === 'string' &&
    typeof value['displayName'] === 'string' &&
    typeof value['slug'] === 'string' &&
    typeof value['language'] === 'string' &&
    typeof value['rarity'] === 'string' &&
    typeof value['imagePath'] === 'string' &&
    value['imagePath'].startsWith('./card-database/images/') &&
    typeof value['color'] === 'string' &&
    typeof value['cardType'] === 'string' &&
    typeof value['printNumber'] === 'string' &&
    typeof value['owned'] === 'boolean' &&
    typeof set['name'] === 'string' &&
    typeof set['code'] === 'string' &&
    Array.isArray(value['classifications']) &&
    Array.isArray(value['keywords']) &&
    (typeof value['rulesText'] === 'string' || value['rulesText'] === null) &&
    (typeof value['flavorText'] === 'string' || value['flavorText'] === null);
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected readonly collection = signal<CollectionCard[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal('');
  protected readonly searchTerm = signal('');
  protected readonly selectedCategory = signal('All');
  protected readonly selectedOwnership = signal('all');
  protected readonly sortOrder = signal('cardNumber');
  protected readonly currentPage = signal(1);

  protected readonly categories = computed(() =>
    [...new Set(this.collection().map((card) => card.cardType))].sort(),
  );
  protected readonly visibleCards = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const category = this.selectedCategory();
    const ownership = this.selectedOwnership();

    return this.collection()
      .filter((card) => category === 'All' || card.cardType === category)
      .filter((card) => ownership === 'all' || (ownership === 'owned' ? card.owned : !card.owned))
      .filter((card) =>
        [
          card.name,
          card.subname ?? '',
          card.displayName,
          card.set.name,
          card.cardType,
          card.rarity,
          card.rulesText ?? '',
          card.flavorText ?? '',
        ].some((value) => value.toLocaleLowerCase().includes(query)),
      )
      .sort((a, b) => {
        if (this.sortOrder() === 'cardNumber') {
          const setOrderDifference =
            (CARD_SET_ORDER.get(a.set.code) ?? Number.MAX_SAFE_INTEGER) -
            (CARD_SET_ORDER.get(b.set.code) ?? Number.MAX_SAFE_INTEGER);
          return setOrderDifference ||
            a.printNumber.localeCompare(b.printNumber, undefined, { numeric: true, sensitivity: 'base' }) ||
            a.set.name.localeCompare(b.set.name) ||
            a.displayName.localeCompare(b.displayName);
        }
        if (this.sortOrder() === 'type') {
          return a.cardType.localeCompare(b.cardType) || a.displayName.localeCompare(b.displayName);
        }
        return a.displayName.localeCompare(b.displayName);
      });
  });
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.visibleCards().length / CARDS_PER_PAGE)),
  );
  protected readonly pageCards = computed(() => {
    const start = (this.currentPage() - 1) * CARDS_PER_PAGE;
    return this.visibleCards().slice(start, start + CARDS_PER_PAGE);
  });
  protected readonly pageStart = computed(() =>
    this.visibleCards().length === 0 ? 0 : (this.currentPage() - 1) * CARDS_PER_PAGE + 1,
  );
  protected readonly pageEnd = computed(() =>
    Math.min(this.currentPage() * CARDS_PER_PAGE, this.visibleCards().length),
  );

  protected readonly uniqueSets = computed(() =>
    new Set(this.collection().map((card) => card.set.code)).size,
  );
  protected readonly ownedCount = computed(() =>
    this.collection().filter((card) => card.owned).length,
  );

  ngOnInit(): void {
    void this.loadCards();
  }

  protected onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.currentPage.set(1);
  }

  protected setCategory(event: Event): void {
    this.selectedCategory.set((event.target as HTMLSelectElement).value);
    this.currentPage.set(1);
  }

  protected setOwnership(event: Event): void {
    this.selectedOwnership.set((event.target as HTMLSelectElement).value);
    this.currentPage.set(1);
  }

  protected setSortOrder(event: Event): void {
    this.sortOrder.set((event.target as HTMLSelectElement).value);
    this.currentPage.set(1);
  }

  protected previousPage(): void {
    this.currentPage.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.currentPage.update((page) => Math.min(this.totalPages(), page + 1));
  }

  protected artworkClass(card: CollectionCard): string {
    const palette = ['artwork--violet', 'artwork--orange', 'artwork--blue', 'artwork--green', 'artwork--pink', 'artwork--silver'];
    const hash = [...card.id].reduce((sum, character) => sum + character.charCodeAt(0), 0);
    return palette[hash % palette.length];
  }

  protected formatRulesText(text: string): RuleTextSegment[] {
    const segments: RuleTextSegment[] = [];
    const keywordPattern = /\{(Attack|Call|Defeated|Play|Adrenaline|Blocker|Go Solo|Quick)\}/g;
    let previousIndex = 0;

    for (const match of text.matchAll(keywordPattern)) {
      const matchIndex = match.index;
      const keyword = match[1];
      if (matchIndex > previousIndex) {
        segments.push({ text: text.slice(previousIndex, matchIndex), className: null });
      }
      segments.push({ text: keyword.toUpperCase(), className: RULE_TEXT_CLASS[keyword] });
      previousIndex = matchIndex + match[0].length;
    }

    if (previousIndex < text.length) {
      segments.push({ text: text.slice(previousIndex), className: null });
    }
    return segments;
  }

  private async loadCards(): Promise<void> {
    try {
      const response = await fetch('./card-database/cards.json');
      if (!response.ok) {
        throw new Error(`Card data request failed with status ${response.status}.`);
      }

      const payload: unknown = await response.json();
      if (!isRecord(payload) || !Array.isArray(payload['cards'])) {
        throw new Error('Card data has an invalid JSON structure.');
      }
      const cards = payload['cards'].map((card, index) => {
        if (!isCollectionCard(card)) {
          throw new Error(`Card record ${index + 1} has invalid or incomplete fields.`);
        }
        return card;
      });
      if (cards.length === 0) {
        throw new Error('The card database contains no records.');
      }

      this.collection.set(cards);
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'An unexpected error occurred.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
