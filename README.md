# RxJS DNA — The Genetic Code of Reactive Behavior

*How can two cells carry the same instructions and tell different stories over time?*

A neuron helps you remember a face. A muscle cell helps you smile when you see it again. The two cells carry essentially the same genome. Part of what makes them different is **which instructions they use, when they use them and how strongly they express them**.

That observation gives us a way to think about RxJS. Give two reactive workflows the same instructions and the same sequence of values. Change only the signals that regulate them. What will each workflow express?

> **RxJS DNA is the set of composable reactive instructions from which an executing system produces behavior over time.**

[Hans Schenker](https://github.com/hansschenker) proposed the comparison after watching [this video about the human genome](https://www.youtube.com/watch?v=aqvcsilLS5M). The explanation, model and examples were developed in conversation with [ChatGPT](https://chatgpt.com/) (OpenAI).  
*RxJS from First Principles · RxJS 7.8.2 · 17 December 2026*

## 1. Instructions and expression

At [6:29](https://www.youtube.com/watch?v=aqvcsilLS5M&t=389s), the narrator says something that will sound familiar to anyone who has worked with Observables.

> The genome does nothing on its own. It must be read.

An Observable describes a reactive computation. A subscription can start an on-demand execution or connect an observer to a shared execution already in progress. A live source can have a history before we connect to it.

We once called a workflow a **blueprint**. The DNA analogy helps us say what that blueprint contains. It describes what can happen, which events matter, what must be remembered and how to respond. That makes it a **semantic model** of the intended behavior.

| Human biology | A corresponding idea in RxJS |
| --- | --- |
| Four DNA bases, A, T, C and G | A search for a small vocabulary of reactive primitives |
| A gene | A reusable behavior specification |
| A regulatory region | A rule governing when a behavior can be expressed |
| A genome | The full set of instructions available to a workflow |
| Cellular machinery | The runtime that carries out the instructions |
| Environmental signals | Events arriving from sources over time |
| Gene regulation | Control Observables interpreted by policies |
| Cellular memory | State retained from earlier events |
| An observable characteristic | An aspect of behavior visible in an execution trace |
| A change in the DNA sequence | A change in the specification itself |

This is a teaching analogy. Biological regulation includes many mechanisms and degrees of expression. We will use a Boolean switch to isolate one question. Even the meaning of sequence differs here. A base has a **position** along DNA. An emitted value has a **time** in an execution.

## 2. How a control changes the flow

At [8:19](https://www.youtube.com/watch?v=aqvcsilLS5M&t=499s), the video compares a neuron and a skin cell. Much of the same genetic information is available to both. Each cell uses a different selection of it.

In a reactive workflow we can draw the **Data Observable** horizontally. The **Control Observable** enters vertically. The policy tells us what a change in control means.

```mermaid
flowchart TB
    Control["Control Observable"] --> Permission["Latest permission"]
    subgraph Admission["Admission policy"]
        direction LR
        Data["Data Observable"] --> Gate{"Allowed?"}
        Gate -->|Yes| Result["Output"]
        Gate -->|No| Drop["Discard this value"]
    end
    Permission --> Admission
```

| What do we want to control? | A question for the policy |
| --- | --- |
| Lifetime | When does the workflow start or stop listening? |
| Admission | May this value enter the next step? |
| Emission | What event releases an output? |
| Timing | How long must we wait? |
| Accumulation | What do we remember, and when do we reset it? |
| Segmentation | Where does one group end and the next begin? |

Our two cells will use **admission control**. The control can change the answer to a question that the next data value will ask.

## 3. Two cells, one rule

> Whenever a value arrives, let it pass if the latest permission is ON. Otherwise discard it. A change of permission alone emits nothing.

Both cells connect at time 0. They share one Data Observable. Each has its own Control Observable. The numbers below are virtual clock ticks.

| Time | Shared data | Cell 1 permission | Cell 1 output | Cell 2 permission | Cell 2 output |
| ---: | :---: | :---: | :---: | :---: | :---: |
| 0 | — | ON | — | OFF | — |
| 1 | A | ON | A | OFF | — |
| 2 | — | OFF | — | ON | — |
| 3 | B | OFF | — | ON | B |
| 4 | — | ON | — | OFF | — |
| 5 | C | ON | C | OFF | — |
| 7 | Complete | — | Complete | — | Complete |

In time–value pairs, the shared input is `[(1,A), (3,B), (5,C)]`.

- **Cell 1** expresses `[(1,A), (5,C)]`.
- **Cell 2** expresses `[(3,B)]`.

The most revealing moment is **time 4**, when neither cell emits anything. Cell 1 has just regained permission. Does it now receive the B it missed? No. It remembers permission. It has no stored B to release. At time 5, C arrives and passes.

That silence tells us something important about the rule. A control event changes what the next data event may do. The data event remains the trigger.

### The same rule in a familiar setting

Imagine that A, B and C are mouse clicks and the permission means *Shift is held*. Pressing Shift after a click never turns the earlier click into a Shift-click. Releasing Shift leaves the listener connected, ready for the next press.

**The domain can change. The RxJS machine stays the same.**

## 4. What is the smallest memory this behavior needs?

Assume the input events arrive in a definite order. While the gate is active, it begins closed and handles one event at a time.

| Event | State after the event | Action |
| --- | --- | --- |
| Permission becomes ON | Open | Emit nothing |
| Permission becomes OFF | Closed | Emit nothing |
| Data arrives while open | Open | Forward the value |
| Data arrives while closed | Closed | Discard the value |

**Why is memory necessary?** Imagine two histories. The first ends in ON, the second in OFF. Give both the very same next event, A. One must forward A and the other must stay silent. A deterministic machine that has forgotten the difference cannot give both correct answers.

**How much memory is sufficient?** One Boolean records everything those histories need to tell us about the next admission decision. Before the first permission arrives, the gate behaves as it does after OFF.

So **one bit is necessary and sufficient for this admission decision**. This is a result about the abstract rule. An RxJS implementation also manages subscriptions, readiness, completion, errors and teardown.

In our Mealy model we write this as `f(S, E) → (S′, A)`. The current state and the incoming event determine the next state and the actions to perform.

## 5. A candidate reactive alphabet

At [7:10](https://www.youtube.com/watch?v=aqvcsilLS5M&t=430s) the video follows a message as a ribosome reads it three letters at a time. Codons specify amino acids or a stop signal. A chain of amino acids folds into a protein. From a small alphabet comes an extraordinary variety of functions.

Can we follow a similar path from **reactive primitives** to elementary behaviors, composed behaviors, workflows and entire applications? We can begin with four responsibilities and test how far they take us.

| Responsibility | Question | In the two-cell example |
| --- | --- | --- |
| **Receive** | What happened? | A data value or a permission arrived. |
| **Remember** | What must survive until the next event? | The latest permission. |
| **Decide** | Which rule applies now? | Only data arriving while open may pass. |
| **Act** | What should happen? | Forward the value or stay silent. |

The number four is a proposal. A list of responsibilities is a starting point for discovering primitives. To establish a minimal alphabet we would need to specify what each primitive can do, which ways of composing them are allowed and how to recognize equivalent behavior.

For example, if *Decide* can hide an entire RxJS implementation inside an unrestricted function, counting primitives tells us very little.

### From a behavior specification to a trace

**Behavior specification = Strategy + Policy + Parameterization**

| Part | Our choice |
| --- | --- |
| Strategy | Regulate admission using remembered state. |
| Policy | Check permission on each data arrival. Discard denied values. |
| Parameterization | Begin closed. Use the supplied Boolean control source. |

**Expressed behavior = Execute(specification, initial state, environment)**

The environment supplies actual events, their order and timing, and the connections through which they arrive. A trace records what was expressed in one execution. Many different rules can fit the same short trace.

### A small change in the instructions

Keep Cell 1's data and control history fixed. Change just the meaning of OFF.

| Instructions | Values observed | What happens at time 2? |
| --- | --- | --- |
| Open once, on the first ON | A, B, C | Later permission changes have no effect. |
| Check the latest permission each time | A, C | Close temporarily. Reopening at 4 allows C. |
| End on the first OFF | A | Complete. Reopening at 4 cannot revive this subscription. |

Changing the environment gave us two cells. Changing the rule gave us three behaviors. This distinction lets us design tests that reveal **which instructions are actually in force**.

## 6. The RxJS 7.8.2 expression

`withLatestFrom` lets each data arrival consult the latest permission. `filter` applies the rule. `map` returns the original value. The value can be a letter, a click or a domain action.

```ts
import {
  filter, map, share, withLatestFrom,
  type MonoTypeOperatorFunction, type Observable,
} from 'rxjs'

const regulateExpression = <T,>(
  enabled$: Observable<boolean>
): MonoTypeOperatorFunction<T> =>
  (data$: Observable<T>): Observable<T> =>
    data$.pipe(
      withLatestFrom(enabled$),
      filter(([, enabled]) => enabled),
      map(([value]) => value)
    )
```

Place sharing **before** the two gates. Both cells then see one source execution, while each gate retains its own permission.

```ts
const data$: Observable<string> = source$.pipe(share())

const cellOne$: Observable<string> =
  data$.pipe(regulateExpression<string>(controlOne$))
const cellTwo$: Observable<string> =
  data$.pipe(regulateExpression<string>(controlTwo$))
```

Before the first permission, data is discarded. A control that completes after providing a value leaves its last permission in force. Data completion completes the output. An error from either active input terminates the workflow. Cancelling a cell releases its input subscriptions. With the default `share()` policy, the other cell can keep the shared source connected.

One detail matters in the three-policy comparison. Both `true` and `false` count as emissions. For “end on OFF”, use `takeUntil(permission$.pipe(filter(enabled => !enabled)))`. Passing the raw Boolean stream to `takeUntil` would end Cell 1 at time 0, on its very first ON.

### Run the experiment

The [complete TypeScript example](examples/two-cells.mts) uses the RxJS `TestScheduler`. From the repository root with Node.js 24, run

```sh
npm install --no-save --package-lock=false rxjs@7.8.2
node examples/two-cells.mts
```

The first test checks both output traces, completion at time 7 and a single subscription to the source. The second checks the period before permission, reopening without replay, and cancellation of both inputs at time 8. The third checks all three interpretations of OFF against Cell 1’s input history.

## 7. Where this takes us

The [Five Levels of Reactive Computation](https://github.com/hansschenker/rxjs-5-levels) and [Conceptual Foundations](https://github.com/hansschenker/rxjs-cf) give us a place to connect this analogy to a larger investigation.

| Existing work | What it contributes to RxJS DNA |
| --- | --- |
| Reactive Taxonomy and RxJS Vocabulary | Name the behaviors and their differences. |
| Reactive Knowledge Units | Describe one behavior independently of operator names. |
| Reactive Intention Model and Language | Express what the workflow should do. |
| Reactive Semantic Grammar and Construction Engine | Describe how instructions can be composed and translated. |
| Mealy models and Marble-Driven Development | Predict traces and find inputs that distinguish competing rules. |

Our research question remains open.

> **What is the smallest set of reactive building blocks and composition rules from which we can construct all RxJS 7.8.2 operator behaviors?**

One next experiment is already within reach. Give a gate permission *after* a value arrived. Ask it to release that missed value immediately. Which new memory does that require? Which event has become a trigger?

At [14:43](https://www.youtube.com/watch?v=aqvcsilLS5M&t=883s), the video returns to the relationship between a genome and the living cell that reads it. That is the part of the comparison worth carrying with us.

A workflow can describe every response it is prepared to make. It cannot tell us which face we will see, when we will smile, or which key someone will press next. The instructions are there from the beginning. **The story unfolds over time.**

---

### Further reading

- [Human genome video](https://www.youtube.com/watch?v=aqvcsilLS5M) · Chapters 6, 7 and 11 inspired this comparison.
- [MedlinePlus Genetics — Can genes be turned on and off in cells?](https://medlineplus.gov/genetics/understanding/howgeneswork/geneonoff/)
- RxJS · [withLatestFrom](https://rxjs.dev/api/operators/withLatestFrom) · [share](https://rxjs.dev/api/operators/share) · [skipUntil](https://rxjs.dev/api/operators/skipUntil) · [takeUntil](https://rxjs.dev/api/operators/takeUntil) · [Marble testing](https://rxjs.dev/guide/testing/marble-testing)
