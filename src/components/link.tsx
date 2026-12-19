import { cva, type VariantProps } from 'class-variance-authority';
import { ExternalLink, MoveRight } from 'lucide-react';
// `preact/compat` types `isValidElement` as returning `boolean`; preact core
// types it as a type predicate, which is what narrows `ComponentChild` here.
import { isValidElement } from 'preact';
import type {
  AnchorHTMLAttributes,
  DetailedHTMLProps,
  FC,
  ReactNode,
} from 'react';
import { cn } from './lib/utils';

/**
 * Visual style variants for Link component
 */
/**
 * Visual style variants for Link component
 */
export const LinkVariant = {
  DEFAULT: 'default',
  INVISIBLE_LINK: 'invisible-link',
  BUTTON: 'button',
  BUTTON_OUTLINED: 'button-outlined',
  HOVERABLE: 'hoverable',
} as const;

export type LinkVariant = (typeof LinkVariant)[keyof typeof LinkVariant];

/**
 * Color theme variants for Link component
 */
export const LinkColor = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  DESTRUCTIVE: 'destructive',
  NEUTRAL: 'neutral',
  LIGHT: 'light',
  DARK: 'dark',
  TEXT: 'text',
  TEXT_INVERSE: 'text-inverse',
  ERROR: 'error',
  SUCCESS: 'success',
  CUSTOM: 'custom',
} as const;

export type LinkColor = (typeof LinkColor)[keyof typeof LinkColor];

export const LinkRoundedSize = {
  NONE: 'none',
  SM: 'sm',
  MD: 'md',
  LG: 'lg',
  XL: 'xl',
  TWO_XL: '2xl',
  THREE_XL: '3xl',
  FULL: 'full',
} as const;

export type LinkRoundedSize =
  (typeof LinkRoundedSize)[keyof typeof LinkRoundedSize];

export const LinkSize = {
  SM: 'sm',
  MD: 'md',
  LG: 'lg',
  XL: 'xl',
  CUSTOM: 'custom',
} as const;

export type LinkSize = (typeof LinkSize)[keyof typeof LinkSize];

export const LinkUnderlined = {
  DEFAULT: 'default',
  TRUE: 'true',
  FALSE: 'false',
} as const;

export type LinkUnderlined =
  (typeof LinkUnderlined)[keyof typeof LinkUnderlined];

export const linkVariants = cva(
  'gap-3 transition-all duration-300 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        [LinkVariant.DEFAULT]:
          'h-auto justify-start border-inherit bg-current/0 px-1 font-medium decoration-[1.5] underline-offset-5 hover:bg-current/0 hover:text-current/80 hover:underline hover:underline-offset-6',
        [LinkVariant.INVISIBLE_LINK]:
          'h-auto justify-start border-inherit bg-current/0 px-1',

        [LinkVariant.BUTTON]:
          'relative inline-flex min-h-8 cursor-pointer flex-row items-center justify-center gap-2 rounded-full bg-current px-6 text-center text-sm font-medium text-text ring-0 *:text-text-opposite hover:bg-current/90 hover:ring-5 aria-selected:ring-5 aria-[current]:ring-5 max-md:py-2',

        [LinkVariant.BUTTON_OUTLINED]:
          'relative inline-flex min-h-8 cursor-pointer flex-row items-center justify-center gap-2 rounded-full border-[1.3px] border-current px-6 text-center text-sm font-medium text-text ring-0 *:text-text hover:bg-current/20 hover:ring-5 aria-selected:ring-5 aria-[current]:ring-5 max-md:py-2',

        [LinkVariant.HOVERABLE]:
          'rounded-lg border-none bg-current/0 transition *:text-current! hover:bg-current/10 aria-[current]:bg-current/5',
      },
      roundedSize: {
        [LinkRoundedSize.NONE]: 'rounded-none',
        [LinkRoundedSize.SM]:
          'rounded-lg [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-xl',
        [LinkRoundedSize.MD]:
          'rounded-xl [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-2xl',
        [LinkRoundedSize.LG]:
          'rounded-2xl [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-3xl',
        [LinkRoundedSize.XL]:
          'rounded-3xl [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-4xl',
        [LinkRoundedSize.TWO_XL]:
          'rounded-4xl [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[2.5rem]',
        [LinkRoundedSize.THREE_XL]:
          'rounded-[2.5rem] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[3rem]',
        [LinkRoundedSize.FULL]: 'rounded-full',
      },
      color: {
        [LinkColor.PRIMARY]: 'text-primary',
        [LinkColor.SECONDARY]: 'text-secondary',
        [LinkColor.DESTRUCTIVE]: 'text-destructive',
        [LinkColor.NEUTRAL]: 'text-neutral',
        [LinkColor.LIGHT]: 'text-white',
        [LinkColor.DARK]: 'text-neutral-800',
        [LinkColor.TEXT]: 'text-text',
        [LinkColor.TEXT_INVERSE]: 'text-text-opposite',
        [LinkColor.ERROR]: 'text-error',
        [LinkColor.SUCCESS]: 'text-success',
        [LinkColor.CUSTOM]: '',
      },
      size: {
        [LinkSize.SM]: 'text-sm',
        [LinkSize.MD]: 'text-base',
        [LinkSize.LG]: 'text-lg',
        [LinkSize.XL]: 'text-xl',
        [LinkSize.CUSTOM]: '',
      },
      underlined: {
        [LinkUnderlined.DEFAULT]: '',
        [LinkUnderlined.TRUE]: 'underline',
        [LinkUnderlined.FALSE]: 'no-underline',
      },
    },
    // Compound variants handle height and padding
    compoundVariants: [
      // ---------------------------------------------------------
      // FIX START: Correctly Handle Contrast for TEXT_INVERSE
      // ---------------------------------------------------------
      {
        // Filled Button + Inverse Color (e.g., White Button):
        // We DO NOT override parent text color (it must remain 'text-opposite' so bg-current is white).
        // We ONLY override children to be 'text-text' (Dark) so they show up on white.
        variant: LinkVariant.BUTTON,
        color: LinkColor.TEXT_INVERSE,
        class: '*:text-text',
      },
      {
        // Outlined Button + Inverse Color (e.g., White Border):
        // Parent is 'text-opposite' (Border is white).
        // Children must also be 'text-opposite' (White text) to show on dark background.
        variant: LinkVariant.BUTTON_OUTLINED,
        color: LinkColor.TEXT_INVERSE,
        class: 'text-text-opposite *:text-text-opposite',
      },

      // Min height and padding for button variants
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        size: LinkSize.SM,
        class: 'min-h-7 px-3 text-xs max-md:py-1',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        size: LinkSize.MD,
        class: 'min-h-8 px-6 text-sm max-md:py-2',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        size: LinkSize.LG,
        class: 'min-h-10 px-8 text-lg max-md:py-3',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        size: LinkSize.XL,
        class: 'min-h-11 px-10 text-xl max-md:py-4',
      },
      // Ring color variants
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.PRIMARY,
        class: 'ring-primary/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.SECONDARY,
        class: 'ring-secondary/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.DESTRUCTIVE,
        class: 'ring-destructive/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.NEUTRAL,
        class: 'ring-neutral/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.LIGHT,
        class: 'ring-white/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.DARK,
        class: 'ring-neutral-800/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.TEXT,
        class: 'ring-text/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.TEXT_INVERSE,
        class: 'ring-text-opposite/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.ERROR,
        class: 'ring-error/20',
      },
      {
        variant: [LinkVariant.BUTTON, LinkVariant.BUTTON_OUTLINED],
        color: LinkColor.SUCCESS,
        class: 'ring-success/20',
      },
    ],

    defaultVariants: {
      variant: LinkVariant.DEFAULT,
      roundedSize: LinkRoundedSize.MD,
      underlined: LinkUnderlined.DEFAULT,
      size: LinkSize.CUSTOM,
    },
  }
);

export type LinkProps = DetailedHTMLProps<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  HTMLAnchorElement
> &
  VariantProps<typeof linkVariants> & {
    label: string;
    isExternalLink?: boolean;
    isPageSection?: boolean;
    isActive?: boolean;
  };

export const checkIsExternalLink = ({
  href,
  isExternalLink: isExternalLinkProp,
}: Pick<LinkProps, 'href' | 'isExternalLink'>): boolean => {
  const isValidHref = typeof href === 'string' && href.trim() !== '';
  const isExternalLink =
    isExternalLinkProp === true ||
    (typeof isExternalLinkProp === 'undefined' &&
      isValidHref &&
      /^https?:\/\//.test(href));

  return isExternalLink;
};

export const isTextChildren = (children: ReactNode): boolean => {
  if (typeof children === 'string' || typeof children === 'number') {
    return true;
  }
  if (Array.isArray(children)) {
    return children.every(isTextChildren);
  }
  if (isValidElement(children)) {
    return isTextChildren(
      (children.props as { children?: ReactNode }).children
    );
  }
  return false;
};

export const Link: FC<LinkProps> = (props) => {
  const {
    variant = LinkVariant.DEFAULT,
    color = LinkColor.CUSTOM,
    roundedSize,
    children,
    label,
    className,
    isActive,
    underlined,
    size: sizeProp,
    isExternalLink: isExternalLinkProp,
    isPageSection: isPageSectionProp,
    rel: relProp,
    target: targetProp,
    ...otherProps
  } = props;

  const isExternalLink = isExternalLinkProp ?? checkIsExternalLink(props);
  // `href` is `Signalish<string | undefined>` under preact's JSX types, so it
  // has to be narrowed to the plain-string case before being inspected.
  const hrefProp = props.href;
  const isPageSection =
    isPageSectionProp ??
    (typeof hrefProp === 'string' && hrefProp.startsWith('#'));

  const isChildrenString = isTextChildren(children);
  const isButton =
    variant === LinkVariant.BUTTON || variant === LinkVariant.BUTTON_OUTLINED;

  const size = sizeProp ?? (isButton ? LinkSize.MD : LinkSize.CUSTOM);

  /**
   * External links always carry the full safety/SEO `rel`, so a caller cannot
   * accidentally strip `nofollow`. Internal links keep whatever the caller asked for.
   */
  const rel = isExternalLink ? 'noopener noreferrer nofollow' : relProp;

  const target = isExternalLink ? '_blank' : (targetProp ?? '_self');

  return (
    // `href` reaches the anchor through `otherProps`: preact 11 pairs `href`
    // with `role` in a union, and re-passing it on its own breaks that pairing.
    // oxlint-disable-next-line jsx-a11y/role-supports-aria-props -- the anchor does get an `href`, via the spread
    <a
      {...otherProps}
      aria-label={label}
      rel={rel}
      target={target}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        linkVariants({
          variant,
          color,
          roundedSize,
          underlined,
          size,
          className,
        })
      )}
    >
      {isButton && isChildrenString ? <span>{children}</span> : children}

      {isExternalLink && isChildrenString && (
        <ExternalLink className="ml-2 inline-block size-4" />
      )}
      {isPageSection && <MoveRight className="ml-2 inline-block size-4" />}
    </a>
  );
};
