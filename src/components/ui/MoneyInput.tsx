import { useState, type InputHTMLAttributes } from 'react';
import { formatMoneyInput, parseMoney } from '../../utils/money';

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onValueChange: (value: number) => void;
}

/** Campo de valor em reais. Guarda o texto digitado para não perder a vírgula durante a digitação. */
export default function MoneyInput({ value, onValueChange, ...props }: MoneyInputProps) {
  const [text, setText] = useState(value ? formatMoneyInput(value) : '');

  // O valor mudou por fora (formulário limpo ou desconto limitado ao subtotal).
  // A tolerância de meio centavo evita um ciclo com valores antigos de mais de duas casas.
  if (Math.abs((parseMoney(text) ?? 0) - value) > 0.0051) {
    setText(value ? formatMoneyInput(value) : '');
  }

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      value={text}
      onChange={(event) => {
        const next = event.target.value.replace(/[^0-9.,]/g, '');
        setText(next);
        onValueChange(parseMoney(next) ?? 0);
      }}
    />
  );
}
