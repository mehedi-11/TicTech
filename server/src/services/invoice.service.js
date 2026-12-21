import PDFDocument from 'pdfkit';

const formatTk = (amount) =>
  `BDT ${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;

/**
 * Generates an order invoice PDF and pipes it directly to the Express response.
 */
export const streamOrderInvoicePdf = (res, order, items) => {
  const doc = new PDFDocument({ size: 'A4', margin: 45 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="TicTech-Invoice-${order.order_number}.pdf"`
  );

  doc.pipe(res);

  // Header
  doc.fontSize(20).font('Helvetica-Bold').fillColor('#131921').text('TicTech Bangladesh');
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#4B5563')
    .text('Authentic Electronics Store | Dhaka, Bangladesh');
  doc.moveDown(0.8);

  doc.fontSize(14).font('Helvetica-Bold').fillColor('#111827').text(`INVOICE #${order.order_number}`);
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#4B5563')
    .text(`Date: ${new Date(order.created_at).toLocaleDateString('en-GB')}`)
    .text(`Status: ${order.status.toUpperCase()} | Payment: ${order.payment_method.toUpperCase()} (${order.payment_status.toUpperCase()})`);

  doc.moveDown(1);

  // Shipping Details
  doc.fontSize(10).font('Helvetica-Bold').fillColor('#111827').text('Bill / Ship To:');
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#374151')
    .text(order.shipping_name)
    .text(`Phone: ${order.shipping_phone}`)
    .text(
      `${order.shipping_address}, ${order.shipping_upazila}, ${order.shipping_district}, ${order.shipping_division}`
    );

  doc.moveDown(1.2);

  // Table Header
  const startX = 45;
  let y = doc.y;
  doc.rect(startX, y, 505, 22).fill('#131921');
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Item', startX + 8, y + 6, { width: 250 })
    .text('Qty', startX + 270, y + 6, { width: 40, align: 'right' })
    .text('Unit Price', startX + 320, y + 6, { width: 85, align: 'right' })
    .text('Total', startX + 415, y + 6, { width: 80, align: 'right' });

  y += 26;
  doc.font('Helvetica').fillColor('#111827');

  for (const item of items) {
    const label = item.variant_label
      ? `${item.product_name} (${item.variant_label})`
      : item.product_name;
    doc
      .fontSize(9)
      .text(label, startX + 8, y, { width: 250 })
      .text(String(item.quantity), startX + 270, y, { width: 40, align: 'right' })
      .text(formatTk(item.unit_price), startX + 320, y, { width: 85, align: 'right' })
      .text(formatTk(item.total_price), startX + 415, y, { width: 80, align: 'right' });

    y += 22;
    doc
      .moveTo(startX, y - 4)
      .lineTo(startX + 505, y - 4)
      .strokeColor('#E5E7EB')
      .stroke();
  }

  y += 10;
  doc
    .fontSize(9)
    .font('Helvetica')
    .text('Subtotal:', startX + 320, y, { width: 85, align: 'right' })
    .text(formatTk(order.subtotal), startX + 415, y, { width: 80, align: 'right' });
  y += 16;

  if (Number(order.discount_amount) > 0) {
    doc
      .text(`Discount (${order.coupon_code || 'Coupon'}):`, startX + 300, y, {
        width: 105,
        align: 'right',
      })
      .text(`-${formatTk(order.discount_amount)}`, startX + 415, y, {
        width: 80,
        align: 'right',
      });
    y += 16;
  }

  doc
    .text('Delivery Fee:', startX + 320, y, { width: 85, align: 'right' })
    .text(formatTk(order.shipping_fee), startX + 415, y, { width: 80, align: 'right' });
  y += 18;

  doc
    .fontSize(11)
    .font('Helvetica-Bold')
    .fillColor('#131921')
    .text('Total:', startX + 320, y, { width: 85, align: 'right' })
    .text(formatTk(order.total), startX + 415, y, { width: 80, align: 'right' });

  doc.moveDown(3);
  doc
    .fontSize(8)
    .font('Helvetica')
    .fillColor('#6B7280')
    .text('Thank you for shopping with TicTech Bangladesh.', 45, doc.y, {
      align: 'center',
      width: 505,
    });

  doc.end();
};
