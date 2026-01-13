import { cn, type ClassValue } from './utils'

type ConfigSchema = Record<string, Record<string, ClassValue>>
type ConfigVariants<T extends ConfigSchema> = {
  [Variant in keyof T]?: keyof T[Variant] | null | undefined
}
type ConfigVariantsMulti<T extends ConfigSchema> = {
  [Variant in keyof T]?: keyof T[Variant] | (keyof T[Variant])[] | null | undefined
}

type CVAConfig<T extends ConfigSchema> = {
  variants?: T
  compoundVariants?: Array<
    Partial<ConfigVariants<T>> & {
      class: ClassValue
    }
  >
  defaultVariants?: Partial<ConfigVariants<T>>
}

type VariantProps<Component extends (...args: any) => any> = Omit<
  Parameters<Component>[0],
  'class' | 'className'
>

function cva<T extends ConfigSchema>(
  base?: ClassValue,
  config?: CVAConfig<T>
) {
  return (props?: ConfigVariantsMulti<T> & { class?: ClassValue; className?: ClassValue }) => {
    if (!config?.variants) {
      return cn(base, props?.class, props?.className)
    }

    const { variants, defaultVariants, compoundVariants } = config

    // Collect variant classes
    const variantClasses: ClassValue[] = [base]

    // Apply variants
    for (const variantName in variants) {
      const variantValue = props?.[variantName as keyof typeof props] ?? defaultVariants?.[variantName]
      
      if (variantValue != null) {
        const variantConfig = variants[variantName]
        if (Array.isArray(variantValue)) {
          // Handle multi-select variants
          for (const value of variantValue) {
            variantClasses.push(variantConfig[value as string])
          }
        } else {
          variantClasses.push(variantConfig[variantValue as string])
        }
      }
    }

    // Apply compound variants
    if (compoundVariants) {
      for (const compoundVariant of compoundVariants) {
        const { class: compoundClass, ...compoundConditions } = compoundVariant
        let shouldApply = true

        for (const conditionKey in compoundConditions) {
          const conditionValue = compoundConditions[conditionKey]
          const propValue = props?.[conditionKey as keyof typeof props] ?? defaultVariants?.[conditionKey]
          
          if (propValue !== conditionValue) {
            shouldApply = false
            break
          }
        }

        if (shouldApply) {
          variantClasses.push(compoundClass)
        }
      }
    }

    return cn(variantClasses, props?.class, props?.className)
  }
}

export { cva, type VariantProps }
