import { deepStrictEqual } from 'node:assert/strict'
import {
  filter, map, share, skipUntil, takeUntil, withLatestFrom,
  type MonoTypeOperatorFunction, type Observable,
} from 'rxjs'
import { TestScheduler } from 'rxjs/testing'

const regulateExpression = <T,>(
  enabled$: Observable<boolean>
): MonoTypeOperatorFunction<T> =>
  (data$: Observable<T>): Observable<T> =>
    data$.pipe(
      withLatestFrom(enabled$),
      filter(([, enabled]) => enabled),
      map(([value]) => value)
    )

const permission: Record<string, boolean> = { y: true, n: false }
const createClock = (): TestScheduler =>
  new TestScheduler((actual: unknown, expected: unknown): void =>
    deepStrictEqual(actual, expected)
  )

// One shared source execution. Each cell remembers its own permission.
createClock().run(({ cold, expectObservable, expectSubscriptions }) => {
  const source$ = cold<string>('-A-B-C-|')
  const data$: Observable<string> = source$.pipe(share())
  const controlOne$: Observable<boolean> = cold('y-n-y--|', permission)
  const controlTwo$: Observable<boolean> = cold('n-y-n--|', permission)

  const cellOne$: Observable<string> =
    data$.pipe(regulateExpression<string>(controlOne$))
  const cellTwo$: Observable<string> =
    data$.pipe(regulateExpression<string>(controlTwo$))

  expectObservable(cellOne$).toBe('-A---C-|')
  expectObservable(cellTwo$).toBe('---B---|')
  expectSubscriptions(source$.subscriptions).toBe('^------!')
})

console.log('Cell 1 emitted A at 1 and C at 5. Cell 2 emitted B at 3.')
console.log('Both completed at 7 after sharing one source subscription.')

// Before permission, A is dropped. Opening at 2 and 6 cannot replay A or B.
// C passes at 7. Cancelling at 8 tears down both inputs before D arrives.
createClock().run(({ cold, expectObservable, expectSubscriptions }) => {
  const data$ = cold<string>('-A---B-C-D-|')
  const enabled$ = cold('--y-n-y---|', permission)
  const result$: Observable<string> =
    data$.pipe(regulateExpression<string>(enabled$))

  const lifetime: string = '^-------!'
  expectObservable(result$, lifetime).toBe('-------C')
  expectSubscriptions(data$.subscriptions).toBe(lifetime)
  expectSubscriptions(enabled$.subscriptions).toBe(lifetime)
})

console.log('Reopening replayed nothing. Cancellation at 8 released both inputs.')

// Same control history, three different policies. Both true and false
// are notifications, so select the intended signal before applying skipUntil or takeUntil.
createClock().run(({ cold, expectObservable }) => {
  const data$: Observable<string> = cold<string>('-A-B-C-|')
  const permission$: Observable<boolean> = cold('y-n-y--|', permission)
  const on$: Observable<boolean> = permission$.pipe(filter(enabled => enabled))
  const off$: Observable<boolean> = permission$.pipe(filter(enabled => !enabled))

  expectObservable(data$.pipe(skipUntil(on$))).toBe('-A-B-C-|')
  expectObservable(data$.pipe(regulateExpression<string>(permission$))).toBe('-A---C-|')
  expectObservable(data$.pipe(takeUntil(off$))).toBe('-A|')
})

console.log('Open once passed A, B, C. Recheck passed A, C. Stop on OFF passed A.')
