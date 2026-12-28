import { formatHuf } from "@/lib/format";
import { labelOf, PRODUCTS } from "@/lib/constants";

export function placeholderValues(input: {
  contactName: string;
  advisorName: string;
  advisorEmail: string;
  advisorPhone: string;
  monthlyDeposit?: number;
  contractAmount?: number;
  termMonths?: number;
  product?: string;
  expectedSavings?: number;
  loanAmount?: number;
  monthlyPayment?: number;
  offerTitle?: string;
}) {
  return {
    ugyfel_nev: input.contactName,
    tanacsado_nev: input.advisorName,
    tanacsado_email: input.advisorEmail,
    tanacsado_telefon: input.advisorPhone,
    havi_befizetes: input.monthlyDeposit ? formatHuf(input.monthlyDeposit) : "",
    szerzodeses_osszeg: input.contractAmount ? formatHuf(input.contractAmount) : "",
    futamido: input.termMonths ? `${input.termMonths} hónap` : "",
    termek: input.product ? labelOf(PRODUCTS, input.product) : "",
    megtakaritas: input.expectedSavings ? formatHuf(input.expectedSavings) : "",
    hitelosszeg: input.loanAmount ? formatHuf(input.loanAmount) : "",
    torleszto: input.monthlyPayment ? formatHuf(input.monthlyPayment) : "",
    ajanlat_cim: input.offerTitle ?? "",
  };
}
