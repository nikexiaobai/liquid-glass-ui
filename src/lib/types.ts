import type { ComponentPropsWithRef, ComponentRef, Context, ElementType } from 'react'

/** Extract props from a component or intrinsic tag, a context's value, or an existing props object. */
export type GetProps<T> =
  T extends Context<infer Value>
    ? Value
    : T extends ElementType
      ? ComponentPropsWithRef<T>
      : T extends object
        ? T
        : never

type ResultOf<T> = T extends (...args: never[]) => infer Result ? Result : never

/** Resolve one defined prop, or the result type of a callback when Mode is "Return". */
export type GetProp<
  T,
  K extends keyof GetProps<T>,
  Mode extends 'Value' | 'Return' = 'Value',
> = Mode extends 'Return' ? ResultOf<GetProps<T>[K]> : NonNullable<GetProps<T>[K]>

/** Resolve the instance exposed by a component or intrinsic tag. */
export type GetRef<T extends ElementType> = ComponentRef<T>
