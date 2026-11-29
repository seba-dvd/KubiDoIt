import { countLabel, type Category } from '@kubidoit/shared';

interface CategoryFilterProps {
  categories: Category[];
  /** Ids of the selected categories; empty = all categories. */
  selected: string[];
  onChange: (selected: string[]) => void;
  grouped: boolean;
  onGroupedChange: (grouped: boolean) => void;
  /** Opens the „Categorie nouă” dialog. */
  onNewCategory: () => void;
  /** How many tasks the current filters show. */
  visibleCount: number;
}

/**
 * Category chips, as in the mobile wireframe: several can be selected (✓), „Resetează” clears them.
 * Below them, the grouping switch and „+ categorie nouă”.
 */
export function CategoryFilter({
  categories,
  selected,
  onChange,
  grouped,
  onGroupedChange,
  onNewCategory,
  visibleCount,
}: CategoryFilterProps) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  return (
    <div className="category-filter">
      <div className="category-filter__row">
        <h2 id="category-filter-title" className="category-filter__title">
          Categorii
        </h2>
        {selected.length > 0 && (
          <button type="button" className="link-button" onClick={() => onChange([])}>
            Resetează
          </button>
        )}
      </div>
      <p className="muted category-filter__hint">Alege una sau mai multe categorii.</p>
      <div className="filters" role="group" aria-labelledby="category-filter-title">
        {categories.map((category) => {
          const isSelected = selected.includes(category.id);
          return (
            <button
              key={category.id}
              type="button"
              className="filter"
              aria-pressed={isSelected}
              onClick={() => toggle(category.id)}
            >
              {isSelected && <span aria-hidden="true">✓ </span>}
              {category.name}
            </button>
          );
        })}
        <button type="button" className="filter filter--add" onClick={onNewCategory}>
          + categorie nouă
        </button>
      </div>
      <div className="category-filter__row category-filter__summary">
        <span>
          {selected.length > 0
            ? countLabel(selected.length, 'categorie selectată', 'categorii selectate')
            : 'Toate categoriile'}{' '}
          · {countLabel(visibleCount, 'activitate', 'activități')}
        </span>
        <label className="switch">
          <input
            type="checkbox"
            role="switch"
            checked={grouped}
            onChange={(event) => onGroupedChange(event.target.checked)}
          />
          Grupează pe categorii
        </label>
      </div>
    </div>
  );
}
