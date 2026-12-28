export type ProductId = "otthontervezo" | "jovoepito";
export type LoanTypeId = "celbaero" | "tovabblepo" | "megvalosito" | "banki";

export type Modality = {
  termMonths: number;
  depositRatePermille: number;
  minContract: number;
  maxContract: number;
  loanTermMonths: number;
  bonusPercent: number;
  modeled?: boolean;
};

export type CalculatorInput = {
  product: ProductId;
  monthlyDeposit: number;
  termMonths: number;
  contractCount: number;
  openingFeePercent: number;
  accountFee: number;
  depositInterestPercent: number;
  bonusPercent: number;
  extraBonus: boolean;
  extraBonusPercent: number;
  loanType: LoanTypeId;
  loanRatePercent: number;
  bridgeRatePercent: number;
  bridgeMonths: number;
  bankRatePercent: number;
  bankTermMonths: number;
  appraisalFee: number;
  disbursementFee: number;
  mortgageFee: number;
};

export type SavingsResult = {
  product: ProductId;
  termMonths: number;
  monthlyDeposit: number;
  contractCount: number;
  contractAmount: number;
  totalContractAmount: number;
  ownDeposits: number;
  depositInterest: number;
  bonus: number;
  extraBonus: number;
  openingFee: number;
  accountFees: number;
  expectedSavings: number;
  loanCapacity: number;
  minSavingsShare: number;
  warnings: string[];
};

export type LoanResult = {
  loanType: LoanTypeId;
  loanAmount: number;
  loanTermMonths: number;
  monthlyPayment: number;
  bridgeMonthlyPayment: number;
  totalRepayment: number;
  thmPercent: number;
  fees: number;
};

export type CalculatorResult = {
  input: CalculatorInput;
  savings: SavingsResult;
  loan: LoanResult;
  comparison: {
    otthontervezo: SavingsResult;
    jovoepito: SavingsResult;
  };
};

const ACCOUNT_FEE = 244;

export const OTTHONTERVEZO_MODALITIES: Modality[] = [
  { termMonths: 58, depositRatePermille: 8, minContract: 2_500_000, maxContract: 12_500_000, loanTermMonths: 63, bonusPercent: 5 },
  { termMonths: 80, depositRatePermille: 5, minContract: 4_000_000, maxContract: 20_000_000, loanTermMonths: 81, bonusPercent: 5 },
  { termMonths: 100, depositRatePermille: 4.2, minContract: 4_761_905, maxContract: 23_809_524, loanTermMonths: 97, bonusPercent: 5, modeled: true },
  { termMonths: 125, depositRatePermille: 3.2, minContract: 6_250_000, maxContract: 31_250_000, loanTermMonths: 116, bonusPercent: 5 },
  { termMonths: 159, depositRatePermille: 2.5, minContract: 8_000_000, maxContract: 40_000_000, loanTermMonths: 142, bonusPercent: 5 },
  { termMonths: 199, depositRatePermille: 2, minContract: 10_000_000, maxContract: 50_000_000, loanTermMonths: 162, bonusPercent: 5 },
];

export const JOVOEPITO_MODALITIES: Modality[] = [
  { termMonths: 25, depositRatePermille: 20, minContract: 1_000_000, maxContract: 5_000_000, loanTermMonths: 31, bonusPercent: 4 },
  { termMonths: 36, depositRatePermille: 12.8, minContract: 1_560_000, maxContract: 7_800_000, loanTermMonths: 38, bonusPercent: 6 },
  { termMonths: 58, depositRatePermille: 8, minContract: 2_500_000, maxContract: 12_500_000, loanTermMonths: 70, bonusPercent: 8 },
  { termMonths: 80, depositRatePermille: 5, minContract: 4_000_000, maxContract: 20_000_000, loanTermMonths: 90, bonusPercent: 12 },
  { termMonths: 125, depositRatePermille: 3.2, minContract: 6_250_000, maxContract: 31_250_000, loanTermMonths: 132, bonusPercent: 20 },
  { termMonths: 159, depositRatePermille: 2.5, minContract: 8_000_000, maxContract: 40_000_000, loanTermMonths: 109, bonusPercent: 25 },
  { termMonths: 199, depositRatePermille: 2, minContract: 10_000_000, maxContract: 50_000_000, loanTermMonths: 115, bonusPercent: 30 },
];

export function modalitiesFor(product: ProductId) {
  return product === "otthontervezo" ? OTTHONTERVEZO_MODALITIES : JOVOEPITO_MODALITIES;
}

export function defaultInput(product: ProductId = "otthontervezo"): CalculatorInput {
  const modality = modalitiesFor(product)[product === "otthontervezo" ? 3 : 4];
  return {
    product,
    monthlyDeposit: 50_000,
    termMonths: modality.termMonths,
    contractCount: 1,
    openingFeePercent: 1,
    accountFee: ACCOUNT_FEE,
    depositInterestPercent: 0.1,
    bonusPercent: modality.bonusPercent,
    extraBonus: false,
    extraBonusPercent: 10,
    loanType: product === "otthontervezo" ? "celbaero" : "celbaero",
    loanRatePercent: product === "otthontervezo" ? 2.85 : 7.5,
    bridgeRatePercent: 7.5,
    bridgeMonths: modality.termMonths,
    bankRatePercent: 6.5,
    bankTermMonths: 240,
    appraisalFee: 65_000,
    disbursementFee: 50_000,
    mortgageFee: 90_700,
  };
}

function roundHuf(value: number) {
  return Math.round(value);
}

function modalityOf(product: ProductId, termMonths: number) {
  const list = modalitiesFor(product);
  return list.find((item) => item.termMonths === termMonths) ?? list[0];
}

function minSavingsShare(product: ProductId, termMonths: number) {
  if (product === "jovoepito" && termMonths === 25) return 0.5001;
  if (termMonths <= 36) return 0.462;
  if (termMonths <= 58) return 0.464;
  return 0.4;
}

export function extraBonusEligible(termMonths: number, monthlyDeposit: number) {
  return (termMonths === 125 || termMonths === 159 || termMonths === 199) && monthlyDeposit >= 50_000;
}

function simulateSavings(monthly: number, months: number, annualRate: number) {
  const monthlyRate = annualRate / 100 / 12;
  let balance = 0;
  let deposits = 0;
  for (let month = 1; month <= months; month += 1) {
    balance += monthly;
    deposits += monthly;
    balance *= 1 + monthlyRate;
  }
  return { deposits, interest: balance - deposits, balance };
}

function annualBonus(monthly: number, months: number, percent: number) {
  const yearlyCap = monthly * 12;
  let remaining = months;
  let total = 0;
  while (remaining > 0) {
    const slice = Math.min(12, remaining);
    const deposited = Math.min(yearlyCap, monthly * slice);
    total += deposited * (percent / 100);
    remaining -= slice;
  }
  return total;
}

export function calculateSavings(input: CalculatorInput, product = input.product): SavingsResult {
  const warnings: string[] = [];
  const modality = modalityOf(product, input.termMonths);
  const monthly = Math.min(100_000, Math.max(20_000, Math.round(input.monthlyDeposit)));
  if (monthly !== input.monthlyDeposit) {
    warnings.push("A havi befizetés 20 000 és 100 000 Ft között lehet egy szerződésen.");
  }
  const count = Math.min(8, Math.max(1, Math.round(input.contractCount)));
  const contractAmount = roundHuf(monthly / (modality.depositRatePermille / 1000));
  if (contractAmount < modality.minContract || contractAmount > modality.maxContract) {
    warnings.push("A szerződéses összeg a módozat minimuma és maximuma közé esik a tarifális ráta szerint.");
  }
  if (modality.modeled) {
    warnings.push("A 100 hónapos Otthontervező módozat tanácsadói modellezés: a 2026.10.13-i hirdetmény 58/80/125/159/199 hónapot értékesít.");
  }

  const bonusPercent =
    product === input.product
      ? input.bonusPercent
      : modality.bonusPercent;
  const extraOn =
    product === "jovoepito" &&
    (product === input.product ? input.extraBonus : false) &&
    extraBonusEligible(modality.termMonths, monthly);
  if (product === input.product && input.extraBonus && !extraBonusEligible(modality.termMonths, monthly)) {
    warnings.push("Az Extra Kamatbónusz csak 125/159/199 hónap és legalább 50 000 Ft/hó mellett jár.");
  }

  const sim = simulateSavings(monthly, modality.termMonths, input.depositInterestPercent);
  const bonus = annualBonus(monthly, modality.termMonths, bonusPercent);
  const extra = extraOn ? annualBonus(monthly, modality.termMonths, input.extraBonusPercent) : 0;
  const openingFee = contractAmount * (input.openingFeePercent / 100);
  const accountFees = input.accountFee * modality.termMonths;
  const expectedOne = sim.deposits + sim.interest + bonus + extra;
  const loanCapacity = Math.max(0, contractAmount - expectedOne);

  return {
    product,
    termMonths: modality.termMonths,
    monthlyDeposit: monthly,
    contractCount: count,
    contractAmount,
    totalContractAmount: contractAmount * count,
    ownDeposits: roundHuf(sim.deposits * count),
    depositInterest: roundHuf(sim.interest * count),
    bonus: roundHuf(bonus * count),
    extraBonus: roundHuf(extra * count),
    openingFee: roundHuf(openingFee * count),
    accountFees: roundHuf(accountFees * count),
    expectedSavings: roundHuf(expectedOne * count),
    loanCapacity: roundHuf(loanCapacity * count),
    minSavingsShare: minSavingsShare(product, modality.termMonths),
    warnings,
  };
}

export function annuityPayment(principal: number, annualRatePercent: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePercent / 100 / 12;
  if (r === 0) return principal / months;
  const factor = (1 + r) ** months;
  return (principal * r * factor) / (factor - 1);
}

function estimateThm(principal: number, fees: number, payment: number, months: number) {
  const net = principal - fees;
  if (net <= 0 || payment <= 0 || months <= 0) return 0;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    let pv = 0;
    for (let m = 1; m <= months; m += 1) {
      pv += payment / (1 + mid) ** m;
    }
    if (pv > net) low = mid;
    else high = mid;
  }
  const monthly = (low + high) / 2;
  return ((1 + monthly) ** 12 - 1) * 100;
}

export function calculateLoan(input: CalculatorInput, savings: SavingsResult): LoanResult {
  const modality = modalityOf(savings.product, savings.termMonths);
  const fees = input.appraisalFee + input.disbursementFee + input.mortgageFee;
  let loanAmount = savings.loanCapacity;
  let loanTermMonths = modality.loanTermMonths;
  let monthlyPayment = 0;
  let bridgeMonthlyPayment = 0;
  let totalRepayment = 0;

  if (input.loanType === "celbaero") {
    monthlyPayment = annuityPayment(loanAmount, input.loanRatePercent, loanTermMonths);
    totalRepayment = monthlyPayment * loanTermMonths;
  } else if (input.loanType === "tovabblepo") {
    const bridgeMonths = Math.max(1, savings.termMonths - 24);
    loanAmount = savings.totalContractAmount;
    bridgeMonthlyPayment =
      savings.monthlyDeposit * savings.contractCount +
      input.accountFee * savings.contractCount +
      (loanAmount * (input.bridgeRatePercent / 100)) / 12;
    const remaining = Math.max(0, loanAmount - savings.expectedSavings);
    monthlyPayment = annuityPayment(remaining, input.loanRatePercent, loanTermMonths);
    totalRepayment = bridgeMonthlyPayment * bridgeMonths + monthlyPayment * loanTermMonths;
    loanTermMonths = bridgeMonths + loanTermMonths;
  } else if (input.loanType === "megvalosito") {
    loanAmount = savings.totalContractAmount;
    const bridgeMonths = input.bridgeMonths || savings.termMonths;
    bridgeMonthlyPayment =
      savings.monthlyDeposit * savings.contractCount +
      input.accountFee * savings.contractCount +
      (loanAmount * (input.bridgeRatePercent / 100)) / 12;
    const remaining = Math.max(0, loanAmount - savings.expectedSavings);
    monthlyPayment = annuityPayment(remaining, input.loanRatePercent, modality.loanTermMonths);
    totalRepayment = bridgeMonthlyPayment * bridgeMonths + monthlyPayment * modality.loanTermMonths;
    loanTermMonths = bridgeMonths + modality.loanTermMonths;
  } else {
    loanAmount = Math.max(savings.loanCapacity, savings.totalContractAmount - savings.expectedSavings);
    loanTermMonths = input.bankTermMonths;
    monthlyPayment = annuityPayment(loanAmount, input.bankRatePercent, loanTermMonths);
    totalRepayment = monthlyPayment * loanTermMonths;
  }

  const paymentForThm = input.loanType === "celbaero" || input.loanType === "banki" ? monthlyPayment : monthlyPayment || bridgeMonthlyPayment;
  const thmMonths = input.loanType === "celbaero" || input.loanType === "banki" ? loanTermMonths : modality.loanTermMonths;
  const thmPrincipal = input.loanType === "celbaero" || input.loanType === "banki" ? loanAmount : Math.max(1, loanAmount - savings.expectedSavings);

  return {
    loanType: input.loanType,
    loanAmount: roundHuf(loanAmount),
    loanTermMonths,
    monthlyPayment: roundHuf(monthlyPayment),
    bridgeMonthlyPayment: roundHuf(bridgeMonthlyPayment),
    totalRepayment: roundHuf(totalRepayment),
    thmPercent: Math.round(estimateThm(thmPrincipal, fees, paymentForThm, thmMonths) * 100) / 100,
    fees,
  };
}

export function calculate(raw: CalculatorInput): CalculatorResult {
  const product = raw.product;
  const modality = modalityOf(product, raw.termMonths);
  const input: CalculatorInput = {
    ...raw,
    termMonths: modality.termMonths,
    bonusPercent: raw.bonusPercent || modality.bonusPercent,
    loanRatePercent:
      raw.loanRatePercent ||
      (product === "otthontervezo" ? 2.85 : 7.5),
  };
  const savings = calculateSavings(input, product);
  const loan = calculateLoan(input, savings);
  const otherProduct: ProductId = product === "otthontervezo" ? "jovoepito" : "otthontervezo";
  const otherTerms = modalitiesFor(otherProduct).map((item) => item.termMonths);
  const otherTerm = otherTerms.includes(input.termMonths)
    ? input.termMonths
    : otherTerms.reduce((best, term) => (Math.abs(term - input.termMonths) < Math.abs(best - input.termMonths) ? term : best));
  const otherInput = { ...input, product: otherProduct, termMonths: otherTerm, bonusPercent: modalityOf(otherProduct, otherTerm).bonusPercent };

  return {
    input,
    savings,
    loan,
    comparison: {
      otthontervezo: calculateSavings({ ...input, product: "otthontervezo", termMonths: otherProduct === "otthontervezo" ? otherTerm : input.termMonths, bonusPercent: 5, extraBonus: false }, "otthontervezo"),
      jovoepito: calculateSavings(otherProduct === "jovoepito" ? otherInput : { ...input, product: "jovoepito", extraBonus: input.extraBonus }, "jovoepito"),
    },
  };
}

export function applyProductDefaults(input: CalculatorInput, product: ProductId): CalculatorInput {
  const next = defaultInput(product);
  const terms = modalitiesFor(product).map((item) => item.termMonths);
  const termMonths = terms.includes(input.termMonths) ? input.termMonths : next.termMonths;
  const modality = modalityOf(product, termMonths);
  return {
    ...input,
    product,
    termMonths,
    bonusPercent: modality.bonusPercent,
    extraBonus: product === "jovoepito" ? input.extraBonus : false,
    loanRatePercent: product === "otthontervezo" ? 2.85 : 7.5,
    bridgeMonths: termMonths,
  };
}
