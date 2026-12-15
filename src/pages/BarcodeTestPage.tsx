import { code128, drawingSVG, ean8, ean13, itf14 } from '@bwip-js/browser';
import { Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { barcodeTestFixtures } from '../mocks/barcodeTestFixtures';
import { products } from '../mocks/catalog';
import './barcode-test.css';

const encoders = { ean13, ean8, code128, itf14 };
const labels = barcodeTestFixtures.map(fixture => {
  const product = products.find(item => item.itemCode === fixture.itemCode);
  if (!product) throw new Error('Missing product for barcode test label: ' + fixture.itemCode);
  const svg = encoders[fixture.encoder]({
    bcid: fixture.encoder, text: fixture.value, scale: 3, height: 16,
    paddingwidth: 16, paddingheight: 3, backgroundcolor: 'FFFFFF',
    // Keep the ITF scanline clear of the default frame's vertical bearer bars.
    showborder: false,
  }, drawingSVG());
  return { ...fixture, description: product.description, image: 'data:image/svg+xml,' + encodeURIComponent(svg) };
});

export default function BarcodeTestPage() {
  return <div className="barcode-sheet narrow">
    <div className="page-heading">
      <div><h1>Barcode Test Labels</h1><p>SLH Smart Stock · Mock inventory</p></div>
      <button type="button" className="btn primary" onClick={() => window.print()}><Printer size={18} /> Print labels</button>
    </div>
    <p className="barcode-print-hint">Print at 100% scale on white paper. Scan one label at a time and check that the listed UOM is highlighted.</p>
    <div className="barcode-labels">
      {labels.map(label => <section className="card barcode-label" key={label.value}>
        <p>{label.format}</p>
        <h2>{label.description}</h2>
        <dl><div><dt>Item code</dt><dd>{label.itemCode}</dd></div><div><dt>Expected UOM</dt><dd>{label.uom}</dd></div></dl>
        <img src={label.image} alt={label.format + ' barcode for ' + label.value} />
        <p className="barcode-digits">{label.value}</p>
      </section>)}
    </div>
    <Link to="/scanner" className="back-link barcode-scan-link">Open Barcode Scanner</Link>
  </div>;
}
