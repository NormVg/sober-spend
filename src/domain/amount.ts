/**
 * The amount field takes a small sum as well as a number: "25*2+10+43" is 103. It is plain
 * arithmetic (+ - * / and parentheses, with decimals), evaluated when the field loses focus,
 * so a bill you worked out on paper can be typed in one go.
 */

/** Whether the text is a sum rather than a plain number. */
export function isSum(input: string): boolean {
  return /[+\-*/()]/.test(input);
}

/** Evaluates a sum to minor units, or null when it isn't a positive amount. */
export function evaluateAmount(input: string): number | null {
  const text = input.replace(/[\s,]/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!text) return null;
  const value = new Sum(text).parse();
  if (value === null) return null;
  const minor = Math.round(value * 100);
  return Number.isFinite(minor) && minor > 0 ? minor : null;
}

/** Recursive descent over the sum: expression → term → factor → number. */
class Sum {
  private at = 0;

  constructor(private readonly text: string) {}

  parse(): number | null {
    const value = this.expression();
    return value !== null && this.at === this.text.length ? value : null;
  }

  private expression(): number | null {
    let left = this.term();
    if (left === null) return null;
    while (this.peek() === '+' || this.peek() === '-') {
      const op = this.text[this.at++];
      const right = this.term();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private term(): number | null {
    let left = this.factor();
    if (left === null) return null;
    while (this.peek() === '*' || this.peek() === '/') {
      const op = this.text[this.at++];
      const right = this.factor();
      if (right === null || (op === '/' && right === 0)) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  private factor(): number | null {
    const ch = this.peek();
    if (ch === '+' || ch === '-') {
      this.at++;
      const value = this.factor();
      if (value === null) return null;
      return ch === '-' ? -value : value;
    }
    if (ch === '(') {
      this.at++;
      const value = this.expression();
      if (value === null || this.peek() !== ')') return null;
      this.at++;
      return value;
    }
    return this.number();
  }

  private number(): number | null {
    const start = this.at;
    while (/[0-9.]/.test(this.peek() ?? '')) this.at++;
    if (this.at === start) return null;
    const raw = this.text.slice(start, this.at);
    if ((raw.match(/\./g)?.length ?? 0) > 1) return null;
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) ? value : null;
  }

  private peek(): string | undefined {
    return this.text[this.at];
  }
}
