import { memo, type CSSProperties, type ReactNode } from 'react';
import { press, release, tilt } from './tilt';
import {
	badgeBase,
	badgeBig,
	badgeBigMuted,
	badgeBigStrong,
	badgeSmall,
	badgeSmallMuted,
	badgeSmallStrong,
	dotBase,
	kanjiBase,
	kanjiBig,
	kanjiSmall,
	numberBase,
	numberBig,
	numberSmall,
	tileBase,
	tileBig,
	tileSmall
} from './styles';
import type { KanjiItem } from './types';

export type KanjiTileProps<T extends KanjiItem> = {
	item: T;
	onSelect?: (item: T) => void;
	/** Extra inline styles, such as the tile's grid position. */
	style?: CSSProperties;
	/** -1 keeps the tile out of the Tab order (KanjiGrid gives only one tile a Tab stop). */
	tabIndex?: number;
	onFocus?: (item: T) => void;
};

function KanjiTileImpl<T extends KanjiItem>({
	item,
	onSelect,
	style,
	tabIndex,
	onFocus
}: KanjiTileProps<T>) {
	const big = !!item.lessonStart;
	const label = item.label ?? item.id;
	return (
		<button
			type="button"
			aria-label={`${label} ${item.kanji}${item.description ? `, ${item.description}` : ''}`}
			data-id={item.id}
			data-big={big || undefined}
			className={`${tileBase} ${big ? tileBig : tileSmall}`}
			style={style}
			tabIndex={tabIndex}
			onFocus={onFocus ? () => onFocus(item) : undefined}
			onClick={onSelect ? () => onSelect(item) : undefined}
			onPointerMove={tilt}
			onPointerDown={press}
			onPointerUp={release}
			onPointerLeave={release}
			onPointerCancel={release}
		>
			<span className={`${numberBase} ${big ? numberBig : numberSmall}`}>{label}</span>
			{item.badge && (
				<span
					className={`${badgeBase} ${big ? badgeBig : badgeSmall} ${
						big ? (item.badgeStrong ? badgeBigStrong : badgeBigMuted) : item.badgeStrong ? badgeSmallStrong : badgeSmallMuted
					}`}
				>
					{item.badge}
				</span>
			)}
			<span className={`${kanjiBase} ${big ? kanjiBig : kanjiSmall}`}>{item.kanji}</span>
			{item.dot && <span className={dotBase} style={{ backgroundColor: item.dot }} />}
		</button>
	);
}

/** One glass kanji tile. A tile with `lessonStart` is drawn large (2×2 in a KanjiGrid). */
// memo() drops the generic parameter, so restore it with a cast.
export const KanjiTile = memo(KanjiTileImpl) as <T extends KanjiItem>(
	props: KanjiTileProps<T>
) => ReactNode;
