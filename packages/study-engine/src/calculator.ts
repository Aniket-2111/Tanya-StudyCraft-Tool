/**
 * Safe recursive-descent scientific expression evaluator.
 * Strictly avoids eval() and Function() constructors.
 */

type TokenType = 'number' | 'ident' | 'op' | 'lparen' | 'rparen' | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let num = '';
      let dotCount = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) throw new Error('Invalid number format.');
        }
        num += s[i++];
      }
      tokens.push({ type: 'number', value: num });
    } else if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: 'ident', value: id.toLowerCase() });
    } else if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch });
      i++;
    } else {
      throw new Error(`Unexpected character "${ch}".`);
    }
  }

  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error('Factorial requires an integer between 0 and 170.');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function evaluateScientificExpression(
  expression: string,
  angleMode: 'deg' | 'rad' = 'deg'
): number {
  if (!expression.trim()) throw new Error('Enter an expression to calculate.');
  const tokens = tokenize(expression);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const toRad = (v: number) => (angleMode === 'deg' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'deg' ? (v * 180) / Math.PI : v);

  function parseExpression(): number {
    let left = parseTerm();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Cannot divide by zero.');
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (peek().type === 'op' && peek().value === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek().type === 'op' && peek().value === '!') {
      consume();
      val = factorial(val);
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (tok.type === 'number') {
      consume();
      const num = Number(tok.value);
      if (!Number.isFinite(num)) throw new Error('Invalid number.');
      return num;
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek().type !== 'rparen') throw new Error('Missing closing parenthesis.');
      consume();
      return val;
    }
    if (tok.type === 'ident') {
      consume();
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;

      if (peek().type !== 'lparen') {
        throw new Error(`Expected "(" after function "${tok.value}".`);
      }
      consume();
      const arg = parseExpression();
      if (peek().type !== 'rparen') throw new Error(`Missing ")" for "${tok.value}".`);
      consume();

      switch (tok.value) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'asin':
          return fromRad(Math.asin(arg));
        case 'acos':
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'sqrt':
          if (arg < 0) throw new Error('Square root of negative number is undefined in reals.');
          return Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'ln':
          if (arg <= 0) throw new Error('Logarithm requires a positive number.');
          return Math.log(arg);
        case 'log':
          if (arg <= 0) throw new Error('Logarithm requires a positive number.');
          return Math.log10(arg);
        case 'exp':
          return Math.exp(arg);
        case 'round':
          return Math.round(arg);
        default:
          throw new Error(`Unknown function "${tok.value}".`);
      }
    }
    throw new Error('Invalid expression syntax.');
  }

  const result = parseExpression();
  if (peek().type !== 'eof') {
    throw new Error('Unexpected trailing input.');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number.');
  }
  // Clean tiny floating-point noise like sin(180) = 1.2e-16
  return Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
}
