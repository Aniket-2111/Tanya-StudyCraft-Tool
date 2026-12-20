export type PrintColorMode = 'bw' | 'color';
export type PrintPaperType = 'standard-70gsm' | 'premium-80gsm' | 'thick-100gsm';
export type PrintSides = 'single' | 'double';
export type PrintBinding = 'loose' | 'staple' | 'wire-spiral' | 'soft-cover';

export interface PrintRateCard {
  currency: 'INR';
  bwPerPage: number;
  colorPerPage: number;
  doubleSidedDiscountFactor: number; // e.g., 0.9 on printing cost when duplex
  paperSurchargePerSheet: Record<PrintPaperType, number>;
  bindingCostPerCopy: Record<PrintBinding, number>;
  baseDeliveryFee: number;
  freeDeliveryAbove: number;
  isIllustrativeEstimate: boolean;
}

/**
 * Configurable illustrative rate card for Print Studio estimates.
 * Clearly disclosed as NOT live vendor pricing until an authorised provider is configured.
 */
export const DEFAULT_PRINT_RATE_CARD: PrintRateCard = {
  currency: 'INR',
  bwPerPage: 1.5,
  colorPerPage: 6.0,
  doubleSidedDiscountFactor: 0.9,
  paperSurchargePerSheet: {
    'standard-70gsm': 0,
    'premium-80gsm': 0.5,
    'thick-100gsm': 1.2,
  },
  bindingCostPerCopy: {
    loose: 0,
    staple: 15,
    'wire-spiral': 45,
    'soft-cover': 85,
  },
  baseDeliveryFee: 59,
  freeDeliveryAbove: 499,
  isIllustrativeEstimate: true,
};

export interface PrintOrderSpec {
  pageCount: number;
  copies: number;
  colorMode: PrintColorMode;
  paperType: PrintPaperType;
  sides: PrintSides;
  binding: PrintBinding;
  pinCode?: string;
}

export interface PrintQuoteResult {
  totalPagesPrinted: number;
  sheetsPerCopy: number;
  totalSheets: number;
  printCost: number;
  paperCost: number;
  bindingCost: number;
  subtotal: number;
  deliveryFee: number;
  totalEstimate: number;
  currency: 'INR';
  isIllustrativeEstimate: boolean;
}

export function validatePinCode(pinCode: string): {
  validFormat: boolean;
  message: string;
} {
  const cleaned = pinCode.trim();
  if (!/^[1-9]\d{5}$/.test(cleaned)) {
    return {
      validFormat: false,
      message: 'Enter a valid 6-digit Indian PIN code (first digit 1–9).',
    };
  }
  return {
    validFormat: true,
    message:
      'PIN code format is valid. Live courier serviceability and delivery ETA require an authorised fulfilment provider integration.',
  };
}

export function calculatePrintQuote(
  spec: PrintOrderSpec,
  rates: PrintRateCard = DEFAULT_PRINT_RATE_CARD
): PrintQuoteResult {
  const pageCount = Math.max(0, Math.floor(spec.pageCount));
  const copies = Math.max(1, Math.floor(spec.copies));
  const sheetsPerCopy = spec.sides === 'double' ? Math.ceil(pageCount / 2) : pageCount;
  const totalSheets = sheetsPerCopy * copies;
  const totalPagesPrinted = pageCount * copies;

  const basePerPage = spec.colorMode === 'color' ? rates.colorPerPage : rates.bwPerPage;
  const duplexFactor = spec.sides === 'double' ? rates.doubleSidedDiscountFactor : 1;
  const printCost = Number((totalPagesPrinted * basePerPage * duplexFactor).toFixed(2));
  const paperCost = Number((totalSheets * (rates.paperSurchargePerSheet[spec.paperType] ?? 0)).toFixed(2));
  const bindingCost = Number((copies * (rates.bindingCostPerCopy[spec.binding] ?? 0)).toFixed(2));
  const subtotal = Number((printCost + paperCost + bindingCost).toFixed(2));
  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= rates.freeDeliveryAbove ? 0 : rates.baseDeliveryFee;
  const totalEstimate = Number((subtotal + deliveryFee).toFixed(2));

  return {
    totalPagesPrinted,
    sheetsPerCopy,
    totalSheets,
    printCost,
    paperCost,
    bindingCost,
    subtotal,
    deliveryFee,
    totalEstimate,
    currency: rates.currency,
    isIllustrativeEstimate: rates.isIllustrativeEstimate,
  };
}

export function buildPrintOrderSummaryText(
  fileName: string,
  spec: PrintOrderSpec,
  quote: PrintQuoteResult
): string {
  return [
    'STUDYCRAFT — Print Quotation & Order Specification (ESTIMATE)',
    `Document: ${fileName}`,
    `Pages: ${spec.pageCount} | Copies: ${spec.copies}`,
    `Mode: ${spec.colorMode === 'color' ? 'Colour' : 'Black & White'} | Sides: ${spec.sides === 'double' ? 'Double-sided' : 'Single-sided'}`,
    `Paper: ${spec.paperType} | Binding: ${spec.binding}`,
    `Sheets: ${quote.sheetsPerCopy}/copy (${quote.totalSheets} total)`,
    `Estimated Total: INR ${quote.totalEstimate.toFixed(2)} (Print: ${quote.printCost}, Paper: ${quote.paperCost}, Binding: ${quote.bindingCost}, Delivery: ${quote.deliveryFee})`,
    spec.pinCode ? `Delivery PIN: ${spec.pinCode}` : '',
    'Note: Illustrative estimate only. Confirm final price and delivery with your chosen print provider.',
  ]
    .filter(Boolean)
    .join('\n');
}
