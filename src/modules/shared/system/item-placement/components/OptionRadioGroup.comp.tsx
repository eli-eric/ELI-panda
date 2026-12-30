import { useIntl } from 'react-intl'

import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { message } from '@/i18n/src/messages'

import type { PlacementOption } from '../utils/placementOptions'

interface OptionRadioGroupProps<V extends string> {
    name: string
    label: string
    options: PlacementOption<V>[]
    value: V | null
    onChange: (value: V) => void
    getOptionLabel: (value: V) => string
}

/** Radio list of placement options; a disabled option shows why it is unavailable. */
export const OptionRadioGroup = <V extends string>({
    name,
    label,
    options,
    value,
    onChange,
    getOptionLabel,
}: OptionRadioGroupProps<V>) => {
    const { formatMessage: fm } = useIntl()
    return (
        <fieldset className="space-y-2" data-testid={`placement-${name}`}>
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <RadioGroup
                value={value ?? ''}
                onValueChange={next => onChange(next as V)}
                className="gap-2"
            >
                {options.map(option => {
                    const id = `placement-${name}-${option.value}`
                    const disabled = option.disabledReason !== null
                    return (
                        <div key={option.value} className="flex items-start gap-2">
                            <RadioGroupItem
                                value={option.value}
                                id={id}
                                disabled={disabled}
                                className="mt-0.5"
                                data-testid={id}
                            />
                            <Label
                                htmlFor={id}
                                className="flex flex-col items-start gap-0 font-normal cursor-pointer peer-disabled:cursor-not-allowed"
                            >
                                <span className={disabled ? 'text-muted-foreground' : undefined}>
                                    {getOptionLabel(option.value)}
                                </span>
                                {option.disabledReason && (
                                    <span
                                        className="text-xs text-muted-foreground"
                                        data-testid={`${id}-reason`}
                                    >
                                        {fm({
                                            id: message.itemPlacement.reasons[
                                                option.disabledReason
                                            ],
                                        })}
                                    </span>
                                )}
                            </Label>
                        </div>
                    )
                })}
            </RadioGroup>
        </fieldset>
    )
}
