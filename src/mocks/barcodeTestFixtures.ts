export function gtin(body: string) {
  const sum = [...body].reverse().reduce((total, digit, index) =>
    total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);
  return body + ((10 - sum % 10) % 10);
}

export const barcodeTestFixtures = [
  { format: 'EAN-13', encoder: 'ean13', value: gtin('200290000010'), itemCode: 'DEMO001', uom: 'PCS' },
  { format: 'EAN-8', encoder: 'ean8', value: gtin('2001234'), itemCode: 'DEMO003', uom: 'BTL' },
  { format: 'Code 128', encoder: 'code128', value: 'SLH-PACK-001', itemCode: 'DEMO001', uom: 'PACK' },
  { format: 'ITF-14', encoder: 'itf14', value: gtin('1000290000012'), itemCode: 'DEMO001', uom: 'CTN' },
] as const;
