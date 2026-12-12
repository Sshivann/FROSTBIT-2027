import { createSpriteSvgElement, WISH_STAMPS } from '../utils/pixelSprites';
import {
  createWish,
  filterWishes,
  MAX_STORED_WISHES,
  removeWishById,
  sanitizeStoredWishes,
  sanitizeWishCategory,
  sanitizeWishStamp,
  SEED_WISHES,
  validateWishInput,
  type HolidayWish,
  type WishCategory,
  type WishStamp,
} from '../utils/wishes';

const STORAGE_KEY = 'frostbit_holiday_wishes_v1';

export class WishWallController {
  private wishes: HolidayWish[] = [];
  private activeFilter: 'all' | WishCategory = 'all';

  private listEl: HTMLElement;
  private countEl: HTMLElement;
  private formEl: HTMLFormElement;
  private authorInput: HTMLInputElement;
  private locationInput: HTMLInputElement;
  private messageInput: HTMLTextAreaElement;
  private categorySelect: HTMLSelectElement;
  private stampInput: HTMLInputElement;
  private authorErrorEl: HTMLElement;
  private messageErrorEl: HTMLElement;
  private formStatusEl: HTMLElement;
  private previewStampEl: HTMLElement;
  private previewMsgEl: HTMLElement;
  private previewMetaEl: HTMLElement;

  constructor(root: HTMLElement) {
    this.listEl = root.querySelector('#wish-list') as HTMLElement;
    this.countEl = root.querySelector('#wish-count') as HTMLElement;
    this.formEl = root.querySelector('#wish-form') as HTMLFormElement;
    this.authorInput = root.querySelector('#wish-author') as HTMLInputElement;
    this.locationInput = root.querySelector('#wish-location') as HTMLInputElement;
    this.messageInput = root.querySelector('#wish-message') as HTMLTextAreaElement;
    this.categorySelect = root.querySelector('#wish-category') as HTMLSelectElement;
    this.stampInput = root.querySelector('#wish-stamp-value') as HTMLInputElement;
    this.authorErrorEl = root.querySelector('#wish-author-error') as HTMLElement;
    this.messageErrorEl = root.querySelector('#wish-message-error') as HTMLElement;
    this.formStatusEl = root.querySelector('#wish-form-status') as HTMLElement;
    this.previewStampEl = root.querySelector('#wish-preview-stamp') as HTMLElement;
    this.previewMsgEl = root.querySelector('#wish-preview-message') as HTMLElement;
    this.previewMetaEl = root.querySelector('#wish-preview-meta') as HTMLElement;

    this.wishes = this.loadWishes();
    this.bindEvents(root);
    this.renderStampPicker(root);
    this.updatePreview();
    this.renderList();
  }

  public focusComposer(): void {
    this.authorInput.focus();
  }

  private bindEvents(root: HTMLElement): void {
    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    const updateLive = () => this.updatePreview();
    this.authorInput.addEventListener('input', updateLive);
    this.locationInput.addEventListener('input', updateLive);
    this.messageInput.addEventListener('input', updateLive);
    this.categorySelect.addEventListener('change', updateLive);

    // Filter buttons
    const filterBtns = root.querySelectorAll<HTMLButtonElement>('[data-wish-filter]');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = (btn.dataset.wishFilter || 'all') as 'all' | WishCategory;
        this.activeFilter = nextFilter;
        filterBtns.forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        this.renderList();
      });
    });

    // Stamp picker buttons
    const stampBtns = root.querySelectorAll<HTMLButtonElement>('[data-stamp-choice]');
    stampBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = (btn.dataset.stampChoice || 'sleigh') as WishStamp;
        this.stampInput.value = choice;
        stampBtns.forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        this.updatePreview();
      });
    });

    // Delegated delete handler for user-created wishes
    this.listEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-delete-wish]');
      if (!target) return;
      const id = target.dataset.deleteWish;
      if (!id) return;
      this.wishes = removeWishById(this.wishes, id);
      this.saveWishes();
      this.renderList();
    });
  }

  private renderStampPicker(root: HTMLElement): void {
    const stampBtns = root.querySelectorAll<HTMLButtonElement>('[data-stamp-choice]');
    stampBtns.forEach((btn) => {
      const choice = sanitizeWishStamp(btn.dataset.stampChoice);
      const iconSlot = btn.querySelector('.stamp-svg-slot');
      if (iconSlot) {
        iconSlot.replaceChildren(createSpriteSvgElement(WISH_STAMPS[choice], undefined, 'stamp-svg'));
      }
    });
  }

  private handleSubmit(): void {
    const input = {
      author: this.authorInput.value,
      location: this.locationInput.value,
      message: this.messageInput.value,
      category: sanitizeWishCategory(this.categorySelect.value),
      stamp: sanitizeWishStamp(this.stampInput.value),
    };

    const result = validateWishInput(input);
    this.authorErrorEl.textContent = result.errors.author || '';
    this.messageErrorEl.textContent = result.errors.message || '';
    this.authorInput.setAttribute('aria-invalid', String(Boolean(result.errors.author)));
    this.messageInput.setAttribute('aria-invalid', String(Boolean(result.errors.message)));

    if (!result.valid) {
      this.formStatusEl.textContent = 'Please fix the highlighted fields before posting.';
      this.formStatusEl.dataset.state = 'error';
      if (result.errors.author) this.authorInput.focus();
      else if (result.errors.message) this.messageInput.focus();
      return;
    }

    const created = createWish(input);
    this.wishes = [created, ...this.wishes].slice(0, MAX_STORED_WISHES);
    this.saveWishes();

    // Ensure the user's new card is visible if currently filtered out
    if (this.activeFilter !== 'all' && this.activeFilter !== created.category) {
      this.activeFilter = 'all';
      const root = this.formEl.closest('#wishes');
      root?.querySelectorAll<HTMLButtonElement>('[data-wish-filter]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.wishFilter === 'all'));
      });
    }

    this.authorInput.value = '';
    this.locationInput.value = '';
    this.messageInput.value = '';
    this.formStatusEl.textContent = `Postcard from ${created.author} pinned to the wall.`;
    this.formStatusEl.dataset.state = 'success';

    this.updatePreview();
    this.renderList();
  }

  private updatePreview(): void {
    const stamp = sanitizeWishStamp(this.stampInput.value);
    const author = this.authorInput.value.trim() || 'Your Name';
    const loc = this.locationInput.value.trim() || 'North Pole';
    const msg =
      this.messageInput.value.trim() ||
      'Write a short Christmas or New Year wish to preview your pixel postcard.';
    const catLabel =
      sanitizeWishCategory(this.categorySelect.value) === 'newyear'
        ? 'New Year 2027'
        : 'Christmas';

    this.previewStampEl.replaceChildren(
      createSpriteSvgElement(WISH_STAMPS[stamp], undefined, 'postcard-stamp-svg')
    );
    this.previewMsgEl.textContent = msg;
    this.previewMetaEl.textContent = `${author} · ${loc} · ${catLabel}`;
  }

  private renderList(): void {
    const visible = filterWishes(this.wishes, this.activeFilter);
    this.countEl.textContent = `${visible.length} ${visible.length === 1 ? 'postcard' : 'postcards'}`;

    if (visible.length === 0) {
      const emptyEl = document.createElement('p');
      emptyEl.className = 'wish-empty';
      emptyEl.textContent = 'No holiday postcards in this category yet. Send the first one!';
      this.listEl.replaceChildren(emptyEl);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const wish of visible) {
      const card = document.createElement('article');
      card.className = 'wish-card';

      const topRow = document.createElement('div');
      topRow.className = 'wish-card-top';

      const stampWrap = document.createElement('div');
      stampWrap.className = 'wish-stamp-frame';
      const safeStamp = sanitizeWishStamp(wish.stamp);
      stampWrap.appendChild(
        createSpriteSvgElement(WISH_STAMPS[safeStamp], undefined, 'postcard-stamp-svg')
      );

      const meta = document.createElement('div');
      meta.className = 'wish-card-meta';

      const authorEl = document.createElement('h3');
      authorEl.className = 'wish-author';
      authorEl.textContent = wish.author;

      const subEl = document.createElement('p');
      subEl.className = 'wish-sub';
      const catText = wish.category === 'newyear' ? 'New Year' : 'Christmas';
      subEl.textContent = `${wish.location} · ${catText} · ${wish.createdAt}`;

      meta.append(authorEl, subEl);
      topRow.append(stampWrap, meta);

      if (wish.isUserCreated) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'wish-delete-btn';
        delBtn.dataset.deleteWish = wish.id;
        delBtn.setAttribute('aria-label', `Remove wish by ${wish.author}`);
        delBtn.textContent = 'Remove';
        topRow.append(delBtn);
      }

      const body = document.createElement('p');
      body.className = 'wish-body';
      body.textContent = wish.message;

      card.append(topRow, body);
      fragment.appendChild(card);
    }
    this.listEl.replaceChildren(fragment);
  }

  private loadWishes(): HolidayWish[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        const safe = sanitizeStoredWishes(parsed);
        if (safe.length > 0) {
          return safe;
        }
      }
    } catch {
      // Ignore storage failures
    }
    return [...SEED_WISHES];
  }

  private saveWishes(): void {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(this.wishes.slice(0, MAX_STORED_WISHES))
      );
    } catch {
      // Ignore storage failures
    }
  }
}
