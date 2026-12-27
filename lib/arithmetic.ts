/**
 * Works out the plain-number sums in a line of working, such as "2/5 + 5/6 = 7/11", and says whether one is wrong.
 * Letters, units, percentages and anything ambiguous are left alone, so "false" means "found nothing wrong", not "correct".
 */
export function hasFalseSum(text: string): boolean {
  const plain = text.replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/");
  return plain.split(/\n|;|\.\s/).some((sentence) => {
    const sides = sentence.split("=");
    return sides.slice(1).some((right, i) => {
      const a = lastSum(sides[i]);
      const b = firstSum(right);
      return a !== null && b !== null && !sameNumber(a, b);
    });
  });
}

type Sum = { value: number; decimals: number };

// Words that make the number next to them part of something bigger: "log base 2 of 8", "3 times 4 + 2".
const JOINS = /(?:^|[^a-z])(?:of|at|base|choose|mod|times|over|by|plus|minus|per|root|squared|cubed|percent|remainder|hundred|thousand|million|billion|log|ln|exp|sin|cos|tan|sec|csc|cot|lim|det|[a-z])$/i;
const NEXT_JOINS = /^\(?(?:mod|times|over|plus|minus|per|squared|cubed|percent|remainder|hundred|thousand|million|billion|[a-z])(?![a-z])/i;

/** The sum that ends the left side. It must contain an operation: "log base 2 of 8 = 3" is not a claim that 8 is 3. */
function lastSum(side: string): Sum | null {
  let sum = side.match(/(?:sqrt|[\d\s.+\-*/^()])*$/)![0];
  const before = side.slice(0, side.length - sum.length);
  if (before && !/^\s/.test(sum) && !/[\s:(]$/.test(before)) return null;
  if (JOINS.test(before.trimEnd()) || /[<>!~≈≠≤≥%]$/.test(before.trimEnd())) return null;
  sum = sum.trim();
  // "(so 2 + 3" leaves nothing behind, but ")(2) * 3" is half of a longer product.
  return /^[+*/^)]/.test(sum) || (before.trim() && /^-\s/.test(sum)) || !/[\d)]\s*[+\-*/^(]|sqrt/.test(sum) ? null : work(sum);
}

/** The sum that starts the right side. */
function firstSum(side: string): Sum | null {
  const sum = side.match(/^(?:sqrt|[\d\s.+\-*/^()])*/)![0];
  const after = side.slice(sum.length);
  if (/^(?:,\d|[%!°<>])/.test(after) || NEXT_JOINS.test(after) || (/^[a-z]/i.test(after) && !/\s$/.test(sum))) return null;
  // "= 3 (mod 12)" and "(so 2 + 3 = 5)": drop a bracket that opens or closes around words.
  if (/\(\s*$/.test(sum)) return null;
  return work(sum.trim().replace(/\.$/, ""));
}

function sameNumber(a: Sum, b: Sum) {
  // Sums with decimals are often rounded or cut off, so 2/3 = 0.67 and 0.5 * 9.81 * 3^2 = 44 both pass.
  const decimals = Math.max(a.decimals, b.decimals);
  const slack = decimals ? Math.max(10 ** -decimals, Math.abs(a.value) / 100) : 0;
  return Math.abs(a.value - b.value) <= slack + 1e-9 * Math.max(1, Math.abs(a.value), Math.abs(b.value));
}

/** Normal order of operations. Null when the text isn't one complete, unambiguous sum. */
function work(sum: string): Sum | null {
  const open = (sum.match(/\(/g) ?? []).length;
  const close = (sum.match(/\)/g) ?? []).length;
  const text = close === open + 1 && sum.endsWith(")") ? sum.slice(0, -1) : sum;
  const tokens = text.match(/sqrt|\d+(?:\.\d+)?|\.\d+|\S/g) ?? [];
  const decimals = Math.max(0, ...tokens.map((t) => (/^\d*\.\d/.test(t) ? t.split(".")[1].length : 0)));
  let at = 0;
  const unclear = (): never => { throw new SyntaxError("unclear"); };

  const add = (): number => {
    let v = multiply();
    while (tokens[at] === "+" || tokens[at] === "-") v = tokens[at++] === "+" ? v + multiply() : v - multiply();
    return v;
  };
  const multiply = (): number => {
    let v = signed();
    let divided = false;
    for (;;) {
      if (tokens[at] === "*") { at++; v *= signed(); }
      else if (tokens[at] === "/") { at++; divided = true; v /= signed(); }
      // 2(3) is a product, but 6/2(3) can be read two ways.
      else if (tokens[at] === "(" || tokens[at] === "sqrt") v *= divided ? unclear() : power();
      else return v;
    }
  };
  const signed = (): number => {
    if (tokens[at] !== "-") return power();
    at++;
    const from = at;
    const v = power();
    // -2^2 is read as 4 by some and -4 by others.
    return tokens.slice(from, at).includes("^") ? unclear() : -v;
  };
  const power = (): number => {
    const v = single();
    if (tokens[at] !== "^") return v;
    at++;
    return v ** (tokens[at] === "-" ? signed() : power());
  };
  const single = (): number => {
    const t = tokens[at++];
    if (t === "sqrt") return tokens[at] === "(" ? Math.sqrt(single()) : unclear();
    if (t === "(") {
      const v = add();
      return tokens[at++] === ")" ? v : unclear();
    }
    return /^[\d.]+$/.test(t ?? "") && t !== "." ? Number(t) : unclear();
  };

  try {
    const value = add();
    return at === tokens.length && Number.isFinite(value) ? { value, decimals } : null;
  } catch {
    return null;
  }
}
