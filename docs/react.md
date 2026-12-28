# React guidelines

Read this before writing a component, a hook or a route in `apps/web` or `packages/ui`. The goal is
React that any agent can predict from the file name alone, and a UI that feels instant. Rules
marked **[check]** are enforced: `vp check` fails with a message that tells you the fix. The rest is
review discipline; follow it anyway. Sections marked **not built yet** describe patterns to
add when the product needs them. The step-by-step recipe for a feature is in
`docs/architecture.md`, "Recipe: a web feature".

## Where code goes

```
apps/web/src/
  main.tsx              applies the theme and language, creates the QueryClient and router, renders
  router.tsx            createRouter: preloading, pending timings, providers
  page-problem.tsx      in the place of a page that does not exist or did not load, for the router
  routes/               file routes: compose features, declare guards and loaders, nothing else
  features/<name>/
    index.ts            the feature's public API; other features and routes import only this
    components/         rendering and wiring: props in, JSX out, events to hooks
    hooks/              stateful logic (useActionState, useSyncExternalStore, router/query wiring)
    model/              pure logic: plain functions over plain data, tested without a DOM
    api/                data access: query options, oRPC calls, localStorage
  messages/             the interface text: en.ts, and fr.ts typed from it ("Interface text")
  env.ts                the build's settings (import.meta.env), validated; nothing else reads them
  lib/                  cross-feature plumbing: oRPC client (orpc.ts), the map ("The map"), failure types
                        (api-failure.ts), stored preferences, QueryClient, providers, adapters
  testing/              test helpers: renderWithApp, rpcOutput / rpcError
packages/ui/src/        the design system: tokens (styles.css) and primitives on Base UI
```

Four features exist: `features/stations` (the map, the list and the card on the index route), `features/system` (the API's
health on `/system`: `api/`, `model/`, `components/` and their tests), `features/theme` (the light, dark or system preference) and
`features/language` (English or French, the text provider and the switcher). The two preferences are
external stores built with `lib/stored-preference.ts` and read with `useSyncExternalStore` in
`hooks/`. Copy `features/system` for one that reads the API, and
`features/stations` for a screen with its state in the address.

| Rule                                                                       | Enforced by                                                     |
| -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Import another feature only through its `index.ts`                         | **[check]** `repo/boundaries` (modules)                         |
| Only `features/*/api/` and `lib/` import `lib/orpc.ts`                     | **[check]** `repo/boundaries` (zone with `except`)              |
| No `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` outside those  | **[check]** `no-restricted-globals`                             |
| `model/` imports no npm package but `zod` (no React, no router, no IO)     | **[check]** `repo/boundaries` (externals)                       |
| `model/` reads no clock, random source or browser global                   | **[check]** `repo/pure-model`                                   |
| `lib/` imports no feature and no route; features import no route           | **[check]** `repo/boundaries` (zones)                           |
| `packages/ui` imports only React, Base UI, lucide-react, tailwind-variants | **[check]** `repo/boundaries` (externals + zone)                |
| Effect hooks only in `*.effect.ts(x)`, which export only `useXxx` hooks    | **[check]** `repo/no-effect`, `repo/effect-file`                |
| No `useMemo` / `useCallback` / `memo`, however imported                    | **[check]** `repo/no-manual-memo`                               |
| Styling with design tokens only                                            | **[check]** `repo/design-tokens`                                |
| Rules of hooks, React Compiler rules                                       | **[check]** `react/rules-of-hooks`, `react/purity`, ... (below) |
| A `.tsx` file exports components only (except route files)                 | **[check]** `react/only-export-components`                      |
| No `throw` / `try` / `.catch()` outside `*.adapter.ts`                     | **[check]** `repo/no-throw`                                     |
| Route files, components and hooks stay small                               | **[check]** `max-lines`, `max-lines-per-function`, `complexity` |
| File names are kebab-case (route files excepted)                           | **[check]** `unicorn/filename-case`                             |

`model/` may import workspace packages (`@korsa/domain` for what a station is, `@korsa/contracts` for
an input schema, `@korsa/result`) and types from `lib/` (`ApiFailure`); the externals rule counts npm
packages only. Everything else on this page is a guideline; `docs/conventions.md` lists each one.

### Routes are thin

A route file wires a URL to features: guard (`beforeLoad`), data (`loader`), search params
(`validateSearch`) and which feature component renders. Decisions live in `model/`, UI in
`components/`. **[check]** only by size: a route file has at most 150 lines, a function in it 40,
complexity 5.

```tsx
// Good: the route starts the data and composes the feature's components.
export const Route = createFileRoute("/notes")({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(notesQuery);
  },
  component: () => (
    <main className="mx-auto flex max-w-xl flex-col gap-8 p-8">
      <NewNoteForm />
      <NoteList />
    </main>
  ),
});

// Bad: a decision inline in the route, untestable without a router.
beforeLoad: ({ location }) => {
  const target = location.href.startsWith("//") ? "/" : location.href; // half-fixed open redirect
  ...
```

After adding or renaming a route run `vp -C apps/web run routes` (the dev server and
`check:static` do it too) and commit `src/routeTree.gen.ts`.

### Naming

- Files are `kebab-case` (**[check]** `unicorn/filename-case`): `system-status.tsx`,
  `use-theme-preference.ts`, `use-window-size.effect.ts`.
- One exported component per `.tsx`, named like the file (`SystemStatus` in `system-status.tsx`).
- Hooks are `useXxx` in `hooks/use-xxx.ts`; an effect hook's file ends in `.effect.ts`.
- Tests sit next to the code: `theme.test.ts`, `system-status.test.tsx`.
- Named exports only (**[check]** `import/no-default-export`; route files are the exception).

## What a component is for

A component renders props and wires events. Anything else moves out:

| It is...                                          | It goes in    | Example                                        |
| ------------------------------------------------- | ------------- | ---------------------------------------------- |
| a calculation, a validation, a decision           | `model/`      | `parseThemePreference`, `healthFailureMessage` |
| text a person reads                               | `messages/`   | `system.checkAgain` in `en.ts` and `fr.ts`     |
| state that outlives a render, or React wiring     | `hooks/`      | `useThemePreference`, a form's action          |
| a request, storage, anything that leaves the page | `api/`        | `healthQuery`, `theme-preference.ts`           |
| markup and event wiring                           | `components/` | `SystemStatus`                                 |

```tsx
// Good: the component only renders; the hook owns the action, model/ the validation.
export function NewNoteForm() {
  const t = useTranslations("notes");
  const [state, formAction, pending] = useCreateNote();
  return (
    <form action={formAction}>
      ...
      <Button type="submit" variant="primary" pending={pending}>
        {pending ? t("saving") : t("save")}
      </Button>
    </form>
  );
}

// Bad: validation, the network call and navigation inside the component.
function NewNoteForm() {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (title.trim() === "") return setError("Required");
    const res = await fetch("/rpc/notes/create", { ... }); // fails no-restricted-globals
    ...
```

Why: `model/` is tested as plain functions in milliseconds; hooks are reused; components stay
short enough to read at a glance.

## State

### Derive, do not synchronise

If a value can be computed from props, state or the cache, compute it during render. Never copy
it into state and keep the copy updated with an effect.

```tsx
// Good: derived from the current preference.
const [current, setPreference] = useThemePreference();
const others = THEME_PREFERENCES.filter((preference) => preference !== current);

// Bad: a second source of truth that lags one render behind and can drift.
const [others, setOthers] = useState<ThemePreference[]>([]);
useEffect(() => setOthers(build(current)), [current]); // also fails repo/no-effect
```

### Where each kind of state lives

| State                                  | Home                                                | Example                                    |
| -------------------------------------- | --------------------------------------------------- | ------------------------------------------ |
| What the user is looking at, shareable | The URL: path params, `validateSearch` params       | the open station, the map position         |
| Server data                            | TanStack Query cache                                | `healthQuery`                              |
| Facts every route below needs          | Router context, set in `beforeLoad`                 | the session, once there is one             |
| A value owned outside React            | `useSyncExternalStore` over a small store in `api/` | theme preference (localStorage + `<html>`) |
| A form being filled                    | The DOM (uncontrolled inputs) + `useActionState`    | any form                                   |
| Ephemeral UI (open, hovered, selected) | `useState` in the lowest component that needs it    | a menu's open state                        |

- **Colocate first.** Put state in the component that uses it. Lift it to the closest common parent
  only when a sibling needs it; if many distant components need it, it is URL, cache or context
  state, not lifted `useState`.
- **Reset with a key, not an effect.** To start a subtree fresh when an identity changes, give it a
  key: `<Editor key={thing.id} thing={thing} />`. Do not watch the id in an effect and reset
  fields by hand.
- **Uncontrolled by default** for form fields; control an input only when something must react to
  each keystroke (a filter box). Base UI components accept both.

## Effects

An effect runs after render, out of band. It makes a component's behaviour depend on timing
(double renders in Strict Mode, races between effects, an extra render to "catch up"), and it hides
data flow: a reader must simulate the effect to know what is on screen. Agents reach for effects
by habit, for things that have a better tool. So effects are quarantined: **[check]**
`repo/no-effect` allows `useEffect`, `useLayoutEffect`, `useInsertionEffect` and `useEffectEvent`
(which exists only to be called from an effect) only in `*.effect.ts(x)` files, and **[check]**
`repo/effect-file` keeps those files to small named hooks: they export only `useXxx` hooks and
types, use an effect, and stay under 80 lines. `useImperativeHandle` is not quarantined: it
exposes a ref's API and synchronises with nothing outside React.

The only legitimate use is **synchronising with an external system**: something that is not React
and not data you can fetch. Subscribing to the keyboard, a WebSocket, a third-party widget, the
document title, a `ResizeObserver` you cannot replace with CSS. Put it in
`features/<name>/hooks/use-<what>.effect.ts`, one hook per file, and call it from a component.
`features/stations/hooks/` has the first ones: they
open the map, hand it its background, its label and its pins, and keep the address and the map in
step.

Before writing one, check this table:

| You want to...                                     | Do this instead                                            |
| -------------------------------------------------- | ---------------------------------------------------------- |
| compute a value from props/state                   | compute it during render                                   |
| react to a click, a submit, a keypress in a field  | do it in the event handler (or the form action)            |
| fetch data when a page opens                       | a route `loader` + TanStack Query (`api/` query options)   |
| fetch data when an input changes                   | `useQuery` with the input in the key                       |
| redirect when signed out                           | the route's `beforeLoad`                                   |
| read a browser/global store (storage, media query) | `useSyncExternalStore` (see `use-theme-preference.ts`)     |
| reset state when a prop changes                    | a `key` on the component                                   |
| notify a parent of a change                        | call the parent's callback in the same handler             |
| run something once at startup                      | module scope or `main.tsx` (see `themePreference.apply()`) |

`react/set-state-in-effect` **[check]** also rejects the classic "set state in an effect" pattern
inside the files where effects are allowed.

## React Compiler

The React Compiler (babel preset in `apps/web/vite.config.ts`) memoizes every component and hook.
Consequences:

- **No `useMemo`, `useCallback` or `memo`** **[check]** `repo/no-manual-memo` (also through
  `React.useMemo` and destructuring). Write the plain expression or inline function; the
  compiler caches it with exact dependencies. Inline `onClick={() => ...}` and `[...a, ...b]` in
  render are fine. Manual memoization is noise that goes stale: a missing dependency is a bug the
  compiler would not have made.
- **Render must be pure** **[check]** `react/purity`, `react/globals`: no `Math.random()`,
  `Date.now()`, reading/writing module variables or `ref.current` during render (`react/refs`).
  Do it in an event handler, or in a value passed in.
- **Never mutate props, state or values from hooks** **[check]** `react/immutability`:
  `items.push(x)` on state breaks memoization; create new values (`[...items, x]`).
- **Components are defined at module level** **[check]** `react/static-components`; never create a
  component inside another one's render.
- **No suppressions** **[check]** `react/rule-suppression`; if the compiler bails out
  (`react/todo`, `react/unsupported-syntax`), restructure the code.
- A third-party hook that returns unstable or mutable values is reported by
  `react/incompatible-library` **[check]**; wrap it rather than memoizing around it.

## Data and speed

The app should feel instant: content is usually there when the click lands, and when it is not,
the layout does not jump.

- **No requests in components.** Components get data from hooks reading the Query cache; the
  request itself is in `features/<name>/api/` **[check]** (zone + `no-restricted-globals`).
- **Loaders start the work, components read the cache.** A route loader calls the feature's query
  options; the component reads the same options with `useQuery`/`useSuspenseQuery`.

  ```ts
  // Start the request, do not block the navigation (the map and `/system` do this):
  loader: ({ context }) => { void context.queryClient.prefetchQuery(healthQuery); },
  // For data the page cannot render without, block instead:
  loader: ({ context }) => context.queryClient.ensureQueryData(thingQuery(id)),
  ```

- **Preload on intent.** `defaultPreload: "intent"` (`router.tsx`) runs a route's `beforeLoad`,
  loader and code chunk when the pointer rests on a `<Link>` or focus reaches it. Use `<Link>` for
  navigation (never `onClick={() => navigate(...)}` on a div) so preloading works.
- **The router does not cache on top of Query** (`defaultPreloadStaleTime: 0`); Query owns
  freshness. The default `staleTime` (30 s) is set in `lib/query-client.ts`, so moving between
  pages reads the cache. Older data stays on screen while Query refreshes it: when the rider comes
  back to the tab or the page, or the connection returns. Nothing refreshes on a timer.
- **A failed refresh changes nothing.** `isError` is also true when there is data and only its
  refresh failed, and it is false again during a retry. Read `data` first; without it,
  `errorUpdateCount` says whether loading has failed (`features/stations/model/loading.ts`).
- **No request waits for ever.** One that has no whole answer after 8 seconds fails as `unreachable`
  (`lib/orpc.ts`). The API gives up on its database before that (`docs/backend.md`, "Database"), so its
  own error normally arrives. Query asks once more a second later, so a rider waits 17 seconds at
  most before a page says that it can't load.
- **Skeletons, not spinners.** When something is genuinely loading, show `<Skeleton>` shaped like
  the content (`SystemStatus` and `StationsLoading` do). It says nothing about the data: a list that
  is loading is not an empty one. Route pending UI appears only after a delay
  (`defaultPendingMs`, 500 ms) and then stays a minimum time (`defaultPendingMinMs`), so fast
  navigations never flash.
- **A loading state is acceptable** only for data that cannot be preloaded (first visit, search
  results as you type) and never for a whole screen that a loader could have fetched.
- **Writes**: a form action (`useActionState`, see "Forms") or `useMutation` in a hook, calling a
  function from the feature's `api/` that returns a `Result`, then
  `queryClient.invalidateQueries({ queryKey })` (or `setQueryData` with what the server returned).
  For writes that must apply in the same frame and roll back on failure, see "Recipe: local data
  with optimistic writes".
- Submit buttons show progress with `Button`'s `pending` (disabled, still focusable, `aria-busy`)
  and a present-tense label ("Saving…").

## Forms

There is no form yet and no form primitives in `packages/ui` (no `Form`, `Field`,
`Input`); add the controls you need with `docs/architecture.md`, "Recipe: a UI primitive". The
pattern, whatever the primitives:

```tsx
// model/notes.ts: one validator, on the contract's own schema; it names the message to show.
export function validateNewNote(fields: NoteFields): Result<NoteFields, Invalid> {
  const parsed = NewNote.safeParse(fields); // NewNote from @korsa/contracts
  if (parsed.success) return ok(parsed.data);
  ...map each issue to a message key per field ("titleMissing")
}

// hooks/use-create-note.ts: the action validates, calls api/, and returns the next form state.
return useActionState(async (_previous: NewNoteState, data: FormData) => {
  const values = { title: text(data, "title"), body: text(data, "body") };
  const input = validateNewNote(values);
  if (!input.ok) return { values, errors: input.error.fields, formError: null };
  const created = await createNote(input.value); // api/notes.ts, returns a Result
  if (!created.ok) return afterCreateFailure(values, created.error); // model/: field or form error
  await queryClient.invalidateQueries({ queryKey: notesQuery.queryKey });
  return EMPTY_NEW_NOTE;
}, EMPTY_NEW_NOTE);

// components/new-note-form.tsx: errors as values, the label tied to its input.
<form action={formAction}>
  <label htmlFor={`${id}-title`}>{t("title")}</label>
  <Input id={`${id}-title`} name="title" defaultValue={state.values.title}
    invalid={state.errors.title !== undefined} aria-describedby={...} />
  {state.errors.title === undefined ? null : <p id={...}>{t(`error.${state.errors.title}`)}</p>}
  {state.formError === null ? null : <p role="alert">{t(`failure.${state.formError}`)}</p>}
```

- One validator: the `model/` function. Do not add native constraints (`required`,
  `type="email"`, `minLength`): the browser would run its check first and show its message
  instead of ours. Use `inputMode` and `autoComplete` for the keyboard and autofill.
- Bounds come from the contract: a field the API takes is checked with the contract's own Zod
  schema (imported from `@korsa/contracts`, exported from its `index.ts`), with the message
  chosen in `model/` and worded in `src/messages`. Never restate a length or a pattern on the web: it drifts from the server's.
- A refusal the user fixes on one field (a taken title) goes under that field; any other failure
  of the request goes above the submit button, `role="alert"`.
- Echo submitted values back through `defaultValue` so a failed attempt keeps what was typed.
- Messages say what to do: "Enter a title.", not "Invalid input".
- Tie each label to its control with `htmlFor` and the control's `id` (`useId()`):
  `jsx-a11y/label-has-associated-control` **[check]** does not see a design-system `Input`
  wrapped in a `<label>` as a control.

## Errors on the client

The client follows `docs/errors.md`: failures are values, typed from the contract.

- `api/` functions call the client through `fromPromise(() => api.x.y(input), failureOf("x.y"))`
  (`lib/api-failure.ts`), so a call returns `Result<Output, ApiFailure<"x.y">>`: each declared
  error as `{ type: <code in lower case>, ...data }`, plus `invalid_input`, `unreachable` and
  `unexpected`. Name the procedures; `ApiFailure` has no default.
- A query's `queryFn` converts that `Result` at one adapter, `unwrapForQuery`
  (`lib/query.adapter.ts`); the failure comes back as `query.error`, typed by the query options'
  second type argument (`queryOptions<Note[], ListFailure>`).
- The feature's `model/` picks the message of every failure, with a `Record` over the reason or type
  union (`features/system/model/health.ts`): a reason added in the contract does not compile until
  it has a message. The component words it (see "Interface text"). When the screen says the same
  whatever the reason, because the rider can only try again, there is nothing to pick: the component
  words that one message (`StationsNotLoaded`). Use the `Record` as soon as one reason deserves its own.
- A loader or `beforeLoad` failure, a page whose code did not download and a defect while rendering
  show `PageProblem` (`router.tsx`), unless the route has its own `errorComponent`. An address that
  does not exist shows it too.
- Redirects are control flow, not errors: decide with a pure function, then redirect. TanStack
  Router redirects by throwing, so the throw goes in a `lib/redirect.adapter.ts` when the first
  guard needs it.
- Where to show what: next to the field (validation, a refusal about that field), above the
  submit button (the request failed), a toast (an action without a form failed), the error
  component (the page could not load).

## Interface text

Korsa speaks English and French (Arabic is planned), through
[use-intl](https://next-intl.dev/docs/environments/core-library).

- **Every text a person reads is in `src/messages/`**, accessible names (`aria-label`) included: one
  group per feature in `en.ts`, the same keys in `fr.ts`. No text in JSX, `model/`, `hooks/` or
  `api/`. `fr` is typed from `en`, so a missing or leftover translation does not compile
  **[check]**; `messages.test.ts` compares their arguments **[check]**.
- **Components word it**: `const t = useTranslations("system")`, then `t("checkAgain")`. A key that
  does not exist does not compile **[check]**.
- **`model/` decides which message, never its words.** It may not import a translation library, so
  it returns a key from a union it declares, and the component words it:

  ```tsx
  // model/health.ts
  type HealthMessage = "restarting" | "databaseUnavailable" | "unreachable" | "notUnderstood";
  export function healthFailureMessage(failure: HealthFailure): HealthMessage { ... }

  // components/system-status.tsx
  <span>{t(`failure.${healthFailureMessage(health.error)}`)}</span>
  ```

- **Whole sentences, with arguments**: `t("serverTime", { time })` for `"Server time {time}"`, never
  pieces joined in JSX. Counts use ICU plurals: `"{count, plural, one {# note} other {# notes}}"`.
  The compiler does not check that you pass the arguments: look at the screen.
- **Dates, times and numbers** go through `useFormatter()`, which follows the current language;
  never `toLocaleString()`. The exception is a station's coordinates (`coordinatesOf`): always with
  dots, the way map apps read them when pasted.
- **Data is not interface text**: names from a source are shown as the source has them. Neither are
  the names of the languages in the switcher (`language-switcher.tsx`): each is in its own words
  whatever the current one, so there is nothing to translate.
- `packages/ui` holds no text: it takes labels through props.
- Mouad reviews new French text: list it in the handoff.

## Design system (`packages/ui`)

- **Tokens only** **[check]** `repo/design-tokens`. Colours are semantic utilities defined in
  `packages/ui/src/styles.css` (surfaces such as `bg-canvas` and `bg-surface`, text such as
  `text-fg`, `text-fg-muted` and `text-fg-subtle`, borders such as `border-line` and
  `border-line-strong`, the accent, status colours such as `text-success` and `text-danger`), and
  so are the type scale and the radii (Tailwind's shadows are reset; no shadow token exists yet).
  Tailwind's palette is switched off, and arbitrary values that hard-code a colour or a length
  (`w-[13px]`, `bg-[#fff]`, `style={{ color: "#fff" }}`) are rejected. If the design needs a value that does not exist, add a token. Read `styles.css`
  for the current list; it is the source of truth. The rule does not read `.css` files or numeric
  inline styles: keep raw values out of those by hand. A colour that MapLibre paints with
  (`LIGHT_LABEL` in `lib/draw-background.ts`) is the exception: it draws on a canvas, where CSS
  variables do not reach, over a background that has colours of its own.
- **Dark and light** come from `light-dark()` in each token, so components never write `dark:`.
  The theme follows the OS unless the user picks one (`<html data-theme>`, `features/theme`).
- **Start and end, not left and right**, so layouts can mirror for Arabic: `ms-auto`, `pe-4`,
  `start-0`, `text-start`, `border-e`, not `ml-auto`, `pr-4`, `left-0`, `text-left`, `border-r`.
- **Use the primitives** exported from `@korsa/ui` (`packages/ui/src/index.ts`: `Button`, `Drawer`,
  `RadioGroup`, `RadioCard`, `Skeleton`) instead of styling raw elements. Inside `packages/ui`,
  merge classes through the `tv()` recipe's `className` argument (or `cn` from
  `tailwind-variants`, tested with the tokens in `packages/ui/src/cn.test.ts`). It keeps
  only the primitives the screens use; add the next one with the recipe when a screen needs it,
  not before (Knip reports an unused export).
- **No logic, no data** in `packages/ui` **[check]**: components render what they get through props.
- **Icons: lucide-react only.** Icons are decorative: put the meaning in text or a label and pass
  `aria-hidden`. Size comes from the parent; standalone, use `className="size-4"`. Stroke width
  stays at the default.

## The map

MapLibre sits behind `lib/map.ts`: a `MapHandle` with the few things we ask of a map, and a
`MapView` (visible area, position, state of the background) read with `useSyncExternalStore`. Add to
the handle what a screen needs next. No other file imports `maplibre-gl`, except
`lib/draw-background.ts` for its types: the part of `lib/map.ts` that loads the background.

- **It loads on its own.** Only `lib/open-map.ts` imports `lib/map.ts`, through `import()`, and only
  types come from it elsewhere. An ordinary import would put 1 MB in front of every screen.
- **A pin is a `<button>`** rendered into a marker's element, so it is React like the rest. Style the
  button, not the element: MapLibre writes its `transform` and `opacity`. The one exception is the
  `z-index` that raises the selected pin: pins stack by element, so only there does it work
  (`hooks/use-marker.effect.ts`).
- **It needs some height.** `show()` keeps room around the pins (`lib/map-room.ts`: less on a low map),
  and MapLibre moves nothing when that does not fit. The index route has a minimum height for this:
  check a short screen (390 x 664, and 568 x 320) when you put something next to the map.
- **The address says where it is and which station is open** (`features/stations/model/link.ts` reads
  and writes it, broken links included). A movement replaces the current step of the history when it
  ends; opening or closing a station adds one. The map goes where the address says only on Back and
  Forward (`hooks/use-map-address.effect.ts`): following every change makes the two chase each other.
  Another size of the window is not a movement, and does not touch the address. The map reads the
  address when it opens, not before: its code takes a while, and the rider may have gone back.
- **Navigate with `resetScroll: false`** from the map, or the router scrolls the page to the top.
- **Never wait for the background.** Pins and movement work without it. `lib/map-background.ts`
  decides when it counts as missing: its style failed, or something failed and none of it is in view.
  It is asked for again when the connection returns, and at most every 5 seconds when the map moves.
  While the browser has taken the drawing away (a lost WebGL context), the map jumps instead of
  gliding, and dragging it does nothing.
- **Keep the bottom of the map free**: the credits are there, or the line that says the background is
  missing. `lib/map-room.ts` keeps the pins of an area above it.
- **MapLibre's CSS beats Tailwind** (it is in no layer): size the map's element with `h-full w-full`,
  never `absolute`, and put what covers the map next to that element, not in it. The map's box is
  `isolate`, so a raised pin stays under what covers the map.
- **Its background is the only outside service**, configured in `.env` (`.env.example`). It sees
  visitors' IP addresses and where they look. The journeys block it, so check it by eye, in the light
  and dark themes.

## Accessibility baseline

- Every control has an accessible name: a visible label, button text, or an `aria-label` on an
  icon-only button. `jsx-a11y` rules **[check]** catch the common misses.
- Links are links: navigation is `<Link>`, never a button that navigates.
- A disabled control that explains itself stays focusable and carries the reason as
  `aria-description`: a tooltip alone is not announced.
- Everything works with the keyboard; never put `onClick` on a non-interactive element. Base UI
  provides focus management, roving focus in menus and lists, and Escape to close.
- Focus is visible: the base layer draws an outline on `:focus-visible`; do not remove it.
- Errors are announced: a field error is linked to its input (`aria-describedby`,
  `aria-invalid`); a form error has `role="alert"`.
- Text uses the foreground tokens on surfaces for contrast; the subtle text token is for hints
  and placeholders only.
- The e2e suite finds everything by role and accessible name; a screen it cannot drive that way
  has an accessibility bug.

## Narrow screens

The app should work down to a phone's width (about 390px) without a horizontal page scroll.
Inside a page, prefer a container query (`@container` and `@lg:...`) where the room depends on
the column rather than on the viewport. Lists keep their row height and drop secondary columns
as their container narrows.

- **Navigation in a sidebar** becomes a modal drawer below `md`: focus moves into it and back to its
  button when it closes, the page behind is inert, Escape and the backdrop close it.
- **Details of something on the page** (a station's card) are never modal: use `Drawer` from
  `@korsa/ui`. It covers the list, never the map: from the bottom below `sm`, as a panel at the end side
  above. From `xl` it opens next to the list, over the map. The page stays in use, a click outside doesn't close it, Escape does. Say where the focus goes back to
  (`returnFocus`): the button that opened it may be gone by then. `Drawer` floats over the element
  given as `room`, so opening it never resizes the map.

## Tests

See `docs/testing.md`. In short: `model/` as plain functions (Node, fast), hooks and components
only where they hold behaviour (happy-dom + Testing Library, `renderWithApp` and a stubbed
`fetch` answered with `rpcOutput` / `rpcError`), queried by role and label like a user.

## Recipe: local data with optimistic writes (not built yet)

The web reads the API through TanStack Query. When screens need data that is already there
on every click, and writes that apply in the same frame, move the product's entities into a
client-side store (TanStack DB collections over Query, for example). The principles, whatever
the library:

1. **Scope every collection** to what it belongs to (the signed-in user and, if the product has
   them, the tenant), created once by one getter per scope and disposed with it. Collection ids
   and query keys include the scope, so two users never share rows. Signing out disposes every
   scope before the next screen renders.
2. **Preload in the route**: the layout route's loader preloads the collections its screens need,
   in parallel; components read them with live queries in `hooks/`, never with `useState` copies.
3. **One action per intent**, in the feature's `api/`, with two halves: a synchronous
   `onMutate` that applies the change to the collections, and a `mutationFn` that calls the API
   and writes back what the server returned (reconcile). If the call fails, everything
   `onMutate` did rolls back. Mint IDs on the client (a `newId()` in a pure ID package you add,
   `docs/architecture.md`, "Recipe: a table and its first migration") so a new row has its final
   ID from the first frame.
4. **Restrict what an action can call**: hand the `mutationFn` a client typed with only the
   procedures the action lists, so its failure type is exactly their `ApiFailure` and calling
   another does not compile.
5. **Show the outcome as a `Result`**: the hook awaits the action as a `Result` whose error is
   typed from the contract; a button shows a toast, a form puts it on a field, both with the
   message from the one place every reason has one.
6. **What the server assigns** (a sequence number, a slug) is not guessed: show a placeholder
   until it answers.
7. **Test against a fake transport**: a real oRPC client whose link calls test handlers, so the
   test asserts apply, reconcile and roll back through the UI, with a held promise to observe the
   optimistic state.

Everything above stays enforced: the store is in `api/` and `lib/`, no effect syncs it, model
functions shape what live queries return.

## Recipe: gating controls by permission (not built yet)

When the API has a `can()` (`docs/backend.md`, "Recipe: permissions"), the UI asks the same
function, through the current user's access snapshot:

1. **One hook**, `useCan(action, resource)`, typed like `can()`, returning the decision with its
   reason. Nothing else in the web restates a rule.
2. **One component** for action controls, `<Gate decision={...}>{(control) => <Button
   {...control} />}</Gate>`: hidden when the user cannot change the outcome, disabled with the
   reason when they can (focusable, the reason as tooltip and `aria-description`).
3. **A value some may edit** is not "disabled": pick the editor or the read-only rendering with
   `useCan(...).allowed`.
4. **Every deny reason has one message**, in a `Record` over the reason union in a `model/`
   file, also used when the server answers `FORBIDDEN`. A new reason does not compile until it
   has one.
5. **The UI never relies on its own check**: the API enforces every rule again. A gate that was
   stale shows the server's refusal with the same message.
6. If the product has limits beyond permission (a quota), they are the second question of the
   same hook, asked after the permission, so a control cannot skip either or ask them in the
   wrong order.
