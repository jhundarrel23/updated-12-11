/* eslint-disable no-undef */
import React from 'react';

const formatDate = (value) => {
  if (!value) return '—';
  try {
    const date = new Date(value);
    return date.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return value;
  }
};

const formatTime = (value) => {
  if (!value) return '';
  try {
    const date = new Date(value);
    return date.toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
};

const formatCurrency = (amount) => {
  const parsed = Number(amount ?? 0);
  return `₱${parsed.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatQuantity = (quantity) => {
  const parsed = Number(quantity ?? 0);
  return parsed.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const determineUnit = (item, primary) =>
  item.inventory?.unit_of_measure ||
  item.inventory?.unit ||
  primary.inventory?.unit_of_measure ||
  primary.inventory?.unit ||
  item.unit ||
  'units';

const InventoryHistoryReport = React.forwardRef(({ groups = [], summary }, ref) => {
  const generatedAt = summary?.generatedAt ? new Date(summary.generatedAt) : new Date();
  const formattedFilters = summary?.filters ?? {};

  const itemSummaryMap = new Map();
  const stockInSummaryMap = new Map();
  const batchSummaryMap = new Map();
  let stockInGrandQty = 0;
  let stockInGrandValue = 0;

  const rows = groups.map((group, index) => {
    const primary = group.primary || {};
    const statusSummary = Object.entries(group.statusCounts || {})
      .map(([status, count]) => `${status.replace(/_/g, ' ')} (${count})`)
      .join(', ');

    const sourceText = primary.source?.trim();
    const destinationText = primary.destination?.trim();
    const movementSummary = sourceText && destinationText
      ? `${sourceText} → ${destinationText}`
      : sourceText || destinationText || '';

    return {
      index: index + 1,
      item: primary.inventory?.name || 'Unknown Item',
      code: primary.inventory?.code || 'N/A',
      itemId: primary.inventory?.id || primary.inventory_id || `item-${index}`,
      batch: primary.batch?.number || '—',
      movement: group.movementTypes.length > 1
        ? 'Multiple'
        : (group.movementTypes[0] || primary.movement_type || '—'),
      status: statusSummary || primary.status || '—',
      quantity: group.quantityDelta >= 0
        ? `+${formatQuantity(group.quantityDelta)}`
        : `-${formatQuantity(Math.abs(group.quantityDelta))}`,
      balance: group.runningBalance != null ? formatQuantity(group.runningBalance) : '—',
      value: formatCurrency(group.totalValue),
      reference: primary.reference_number || '—',
      program: primary.distribution_summary?.program_title
        || primary.distribution?.program?.title
        || '—',
      date: formatDate(primary.transaction_date),
      time: formatTime(primary.transaction_date || primary.occurred_at),
      movementSummary,
      remarks: primary.remarks || (primary.distribution_summary?.distribution_status?.label) || ''
    };
  });

  groups.forEach((group) => {
    const primary = group.primary || {};
    
    group.items.forEach((item) => {
      const inventoryId = item.inventory?.id || item.inventory_id || item.inventory?.inventory_id;
      if (!inventoryId) return;

      if (!itemSummaryMap.has(inventoryId)) {
        itemSummaryMap.set(inventoryId, {
          id: inventoryId,
          name: item.inventory?.name || 'Unknown Item',
          code: item.inventory?.code || 'N/A',
          stockIn: 0,
          stockOut: 0,
          returns: 0,
          damage: 0,
          expired: 0,
          net: 0
        });
      }

      const summary = itemSummaryMap.get(inventoryId);
      const quantity = Math.abs(Number(item.quantity || 0));
      const unit = determineUnit(item, primary);
      const batchId =
        item.inventory_batch_id ||
        item.batch?.id ||
        item.batch_id ||
        primary.inventory_batch_id ||
        primary.batch?.id ||
        primary.batch_id ||
        `batchless-${inventoryId}`;
      const batchNumber =
        item.batch?.number ||
        item.batch?.batch_number ||
        primary.batch?.number ||
        primary.batch_number ||
        item.batch_number ||
        'Unspecified Batch';
      const batchKey = `${inventoryId}-${batchId}`;

      if (!batchSummaryMap.has(batchKey)) {
        batchSummaryMap.set(batchKey, {
          id: batchKey,
          batchId,
          batchNumber,
          inventoryId,
          itemName: item.inventory?.name || primary.inventory?.name || 'Unknown Item',
          code: item.inventory?.code || primary.inventory?.code || 'N/A',
          unit,
          stockIn: 0,
          stockOut: 0,
          returns: 0,
          damage: 0,
          expired: 0,
          currentBalance: 0
        });
      }

      const batchSummary = batchSummaryMap.get(batchKey);

      if (item.movement_type === 'stock_in') {
        summary.stockIn += quantity;
        summary.net += quantity;
        batchSummary.stockIn += quantity;
        batchSummary.currentBalance += quantity;

        // Determine the source for stock-in items
        let source = 'Unspecified Source';
        
        // Check if this is a return transaction
        if (item.transaction_type === 'return' || 
            item.status === 'returned' || 
            primary.status === 'returned' ||
            item.reference_number?.includes('RETURN') ||
            primary.reference_number?.includes('RETURN')) {
          // For returns, use the source field which typically contains "Program Cancellation" or similar
          source = item.source || primary.source || 'Program Cancellation';
        } else {
          // For regular stock-ins, check multiple possible source fields
          source = item.source || 
                   primary.source || 
                   item.supplier?.name ||
                   primary.supplier?.name ||
                   item.distribution_summary?.program_title ||
                   primary.distribution_summary?.program_title ||
                   'Unspecified Source';
        }

        const stockKey = `${inventoryId}-${source}-${unit}`;

        if (!stockInSummaryMap.has(stockKey)) {
          stockInSummaryMap.set(stockKey, {
            id: stockKey,
            name: item.inventory?.name || primary.inventory?.name || 'Unknown Item',
            code: item.inventory?.code || primary.inventory?.code || 'N/A',
            source,
            unit,
            totalQuantity: 0,
            totalValue: 0
          });
        }

        const stockSummary = stockInSummaryMap.get(stockKey);
        stockSummary.totalQuantity += quantity;
        stockSummary.totalValue += Math.abs(Number(item.total_value || 0));

        stockInGrandQty += quantity;
        stockInGrandValue += Math.abs(Number(item.total_value || 0));
      } else if (item.movement_type === 'stock_out' || item.movement_type === 'distribution') {
        summary.stockOut += quantity;
        summary.net -= quantity;
        batchSummary.stockOut += quantity;
        batchSummary.currentBalance -= quantity;
      }

      if (item.transaction_type === 'return') {
        summary.returns += quantity;
        batchSummary.returns += quantity;
        batchSummary.currentBalance += quantity;
        // Don't adjust net here as it's already handled in stock_in
      }

      if (item.transaction_type === 'damage') {
        summary.damage += quantity;
        summary.net -= quantity;
        batchSummary.damage += quantity;
        batchSummary.currentBalance -= quantity;
      }

      if (item.transaction_type === 'expired') {
        summary.expired += quantity;
        summary.net -= quantity;
        batchSummary.expired += quantity;
        batchSummary.currentBalance -= quantity;
      }
    });
  });

  const itemSummaries = Array.from(itemSummaryMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const stockInSummaries = Array.from(stockInSummaryMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name) || a.source.localeCompare(b.source)
  );
  const batchSummaries = Array.from(batchSummaryMap.values()).sort((a, b) =>
    a.itemName.localeCompare(b.itemName) || a.batchNumber.localeCompare(b.batchNumber)
  );
  const itemBatchSummaries = Array.from(
    batchSummaries.reduce((map, batch) => {
      if (!map.has(batch.inventoryId)) {
        map.set(batch.inventoryId, {
          inventoryId: batch.inventoryId,
          itemName: batch.itemName,
          code: batch.code,
          unit: batch.unit,
          totalIn: 0,
          totalOut: 0,
          totalBalance: 0,
          batches: []
        });
      }
      const entry = map.get(batch.inventoryId);
      entry.totalIn += batch.stockIn;
      entry.totalOut += batch.stockOut;
      entry.totalBalance += batch.currentBalance;
      entry.batches.push(batch);
      return map;
    }, new Map()).values()
  ).sort((a, b) => a.itemName.localeCompare(b.itemName));

  const totalReturns = itemSummaries.reduce((sum, item) => sum + item.returns, 0);
  const totalDamaged = itemSummaries.reduce((sum, item) => sum + item.damage, 0);
  const totalExpired = itemSummaries.reduce((sum, item) => sum + item.expired, 0);
  const totalOutflowQuantity = summary?.totals?.outflowQuantity ?? itemSummaries.reduce(
    (sum, item) => sum + item.stockOut,
    0
  );
  const totalOutflowValue = summary?.totals?.outflowValue ?? 0;

  const metricRows = [
    {
      label: 'Total Stock In',
      qty: summary?.totals?.inflowQuantity ?? stockInGrandQty,
      val: summary?.totals?.inflowValue ?? stockInGrandValue
    },
    {
      label: 'Total Stock Out / Distribution',
      qty: totalOutflowQuantity,
      val: totalOutflowValue
    },
    {
      label: 'Total Returns',
      qty: totalReturns,
      val: 'N/A'
    },
    {
      label: 'Total Damaged',
      qty: totalDamaged,
      val: 'N/A'
    },
    {
      label: 'Total Expired',
      qty: totalExpired,
      val: 'N/A'
    }
  ];

  return (
    <div
      ref={ref}
      style={{
        padding: '24px',
        fontFamily: '"Times New Roman", Times, serif',
        maxWidth: '8.5in',
        margin: '0 auto',
        color: '#000'
      }}
    >
      <style>{`
        @media print {
          @page {
            size: letter;
            margin: 0.5in;
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <header
        style={{
          textAlign: 'center',
          borderBottom: '3px double #000',
          paddingBottom: '20px',
          marginBottom: '24px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}
        >
          <img
            src="/static/images/logo/logo.png"
            alt="MAO Logo"
            style={{ width: 90, height: 90, objectFit: 'contain' }}
          />
          <div style={{ flex: 1, padding: '0 16px' }}>
            <h1 style={{ fontSize: 18, margin: 0, textTransform: 'uppercase' }}>Municipal Agriculture Office</h1>
            <p style={{ margin: 0, fontSize: 14 }}>Municipality of Opol, Misamis Oriental</p>
            <p style={{ margin: 0, fontSize: 13 }}>Region X - Northern Mindanao</p>
          </div>
          <img
            src="/static/images/logo/opol_logo.png"
            alt="Opol Logo"
            style={{ width: 90, height: 90, objectFit: 'contain' }}
          />
        </div>
        <div
          style={{
            backgroundColor: '#000',
            color: '#fff',
            padding: '10px',
            fontWeight: 'bold',
            letterSpacing: '2px'
          }}
        >
          Inventory Transaction History
        </div>
      </header>

      <section style={{ marginBottom: '24px', fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          <div>
            <strong>Report Generated:</strong><br />
            {formatDate(generatedAt)} • {generatedAt.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div>
            <strong>Total Transactions:</strong><br />
            {summary?.totals?.transactions?.toLocaleString() || rows.length}
          </div>
          <div>
            <strong>Movement Filters:</strong><br />
            {formattedFilters.movementType || 'All'}
          </div>
          <div>
            <strong>Status Filters:</strong><br />
            {formattedFilters.movementStatus || 'All'}
          </div>
          <div>
            <strong>Date Range:</strong><br />
            {formattedFilters.dateRange || 'All Dates'}
          </div>
          <div>
            <strong>Coordinator:</strong><br />
            {formattedFilters.coordinator || 'All Coordinators'}
          </div>
        </div>
      </section>

      <section
        style={{
          border: '1px solid #000',
          padding: '14px',
          marginBottom: '24px',
          backgroundColor: '#f9f9f9'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <div>
            <strong>Inflow Quantity:</strong><br />
            {formatQuantity(summary?.totals?.inflowQuantity || 0)}
          </div>
          <div>
            <strong>Outflow Quantity:</strong><br />
            {formatQuantity(summary?.totals?.outflowQuantity || 0)}
          </div>
          <div>
            <strong>Inflow Value:</strong><br />
            {formatCurrency(summary?.totals?.inflowValue || 0)}
          </div>
          <div>
            <strong>Outflow Value:</strong><br />
            {formatCurrency(summary?.totals?.outflowValue || 0)}
          </div>
        </div>
      </section>

      {stockInSummaries.length > 0 && (
        <section style={{ marginBottom: '28px' }}>
          <h3
            style={{
              textTransform: 'uppercase',
              fontSize: 13,
              marginBottom: 8,
              letterSpacing: '1px'
            }}
          >
            Stock-In Breakdown by Source
          </h3>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 11,
              border: '1px solid #000'
            }}
          >
            <thead>
              <tr>
                {['Item', 'Source', 'Unit', 'Total Quantity', 'Total Value'].map((label) => (
                  <th
                    key={label}
                    style={{
                      backgroundColor: '#000',
                      color: '#fff',
                      padding: '8px',
                      border: '1px solid #000',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stockInSummaries.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ border: '1px solid #ccc', padding: '8px' }}>
                    <strong>{entry.name}</strong>
                    <br />
                    <span style={{ color: '#555' }}>{entry.code}</span>
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '8px' }}>{entry.source}</td>
                  <td style={{ border: '1px solid #ccc', padding: '8px' }}>{entry.unit}</td>
                  <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right' }}>
                    {formatQuantity(entry.totalQuantity)}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right' }}>
                    {formatCurrency(entry.totalValue)}
                  </td>
                </tr>
              ))}
              <tr>
                <td
                  colSpan={3}
                  style={{
                    border: '1px solid #000',
                    padding: '10px',
                    textAlign: 'right',
                    fontWeight: 'bold',
                    backgroundColor: '#f3f3f3'
                  }}
                >
                  Total Stock-In
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '10px',
                    textAlign: 'right',
                    fontWeight: 'bold',
                    backgroundColor: '#f3f3f3'
                  }}
                >
                  {formatQuantity(stockInGrandQty)}
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '10px',
                    textAlign: 'right',
                    fontWeight: 'bold',
                    backgroundColor: '#f3f3f3'
                  }}
                >
                  {formatCurrency(stockInGrandValue)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {itemBatchSummaries.length > 0 && (
        <section style={{ marginBottom: '28px' }}>
          <h3
            style={{
              textTransform: 'uppercase',
              fontSize: 13,
              marginBottom: 8,
              letterSpacing: '1px'
            }}
          >
            Item Stock Movement by Batch
          </h3>
          {itemBatchSummaries.map((item) => (
            <div
              key={item.inventoryId}
              style={{
                border: '1px solid #ccc',
                marginBottom: '16px',
                borderRadius: 4,
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  backgroundColor: '#f3f4f6',
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div>
                  <strong>{item.itemName}</strong>
                  <br />
                  <span style={{ fontSize: 11, color: '#555' }}>{item.code}</span>
                </div>
                <div style={{ fontSize: 11 }}>
                  <strong>Stock In:</strong> {formatQuantity(item.totalIn)} {item.unit}
                  <br />
                  <strong>Stock Out:</strong> {formatQuantity(item.totalOut)} {item.unit}
                  <br />
                  <strong>Current Balance:</strong> {formatQuantity(item.totalBalance)} {item.unit}
                </div>
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 11
                }}
              >
                <thead>
                  <tr>
                    {['Batch #', 'Stock In', 'Stock Out / Distribution', 'Current Balance', 'Returns', 'Damaged / Expired'].map((label) => (
                      <th
                        key={label}
                        style={{
                          backgroundColor: '#000',
                          color: '#fff',
                          padding: '6px',
                          border: '1px solid #000',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {item.batches.map((batch) => (
                    <tr key={batch.id}>
                      <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold' }}>
                        {batch.batchNumber}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right', color: '#065f46' }}>
                        +{formatQuantity(batch.stockIn)}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right', color: '#b91c1c' }}>
                        -{formatQuantity(batch.stockOut)}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right', fontWeight: 'bold' }}>
                        {formatQuantity(batch.currentBalance)}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                        {batch.returns > 0 ? `+${formatQuantity(batch.returns)}` : '—'}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                        {batch.damage + batch.expired > 0
                          ? `-${formatQuantity(batch.damage + batch.expired)}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <div
            style={{
              textAlign: 'right',
              fontSize: 12,
              borderTop: '2px solid #000',
              paddingTop: 8
            }}
          >
            <strong>Total Stock Out:</strong>{' '}
            {formatQuantity(itemBatchSummaries.reduce((sum, entry) => sum + entry.totalOut, 0))} units •{' '}
            <strong>Total Current Balance:</strong>{' '}
            {formatQuantity(itemBatchSummaries.reduce((sum, entry) => sum + entry.totalBalance, 0))} units
          </div>
        </section>
      )}

      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: 11,
          border: '1px solid #000'
        }}
      >
        <thead>
          <tr>
            {['#', 'Item / Code', 'Batch', 'Movement', 'Status', 'Qty / Balance', 'Value', 'Reference', 'Program / Route', 'Date & Time'].map((header) => (
              <th
                key={header}
                style={{
                  backgroundColor: '#000',
                  color: '#fff',
                  padding: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  border: '1px solid #000'
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={10} style={{ textAlign: 'center', padding: '16px', border: '1px solid #ccc' }}>
                No transactions available for the selected filters.
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row.index}>
              <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'center' }}>{row.index}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>
                <strong>{row.item}</strong><br />
                <span style={{ color: '#555' }}>{row.code}</span>
              </td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>{row.batch}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px', textTransform: 'capitalize' }}>{row.movement}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>{row.status}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>
                {row.quantity}
                <br />
                <span style={{ fontSize: 10, color: '#555' }}>Balance: {row.balance}</span>
              </td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>{row.value}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>{row.reference}</td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>
                {row.program}
                {row.movementSummary && (
                  <>
                    <br />
                    <span style={{ fontSize: 10, color: '#555' }}>{row.movementSummary}</span>
                  </>
                )}
              </td>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>
                {row.date}
                <br />
                <span style={{ fontSize: 10, color: '#555' }}>{row.time}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section style={{ marginTop: '24px', fontSize: 11, lineHeight: 1.8 }}>
        <div
          style={{
            border: '1px solid #000',
            padding: '12px',
            marginBottom: '18px',
            backgroundColor: '#fafafa'
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr>
                {['Metric', 'Quantity', 'Value (if applicable)'].map((header) => (
                  <th
                    key={header}
                    style={{
                      border: '1px solid #000',
                      padding: '6px',
                      backgroundColor: '#000',
                      color: '#fff',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metricRows.map((row) => (
                <tr key={row.label}>
                  <td style={{ border: '1px solid #ccc', padding: '6px', fontWeight: 'bold' }}>{row.label}</td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                    {formatQuantity(row.qty)}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                    {typeof row.val === 'number' ? formatCurrency(row.val) : row.val}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p>
          <strong>Certification:</strong> This report summarizes all inventory transactions recorded through the OGri
          Connect system within the specified parameters. All entries reflect system-approved movements overseen by the
          Municipal Agriculture Office.
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '48px' }}>
          <div style={{ textAlign: 'center', flex: 1, marginRight: '32px' }}>
            <div style={{ borderTop: '1px solid #000', paddingTop: '6px', fontWeight: 'bold' }}>
              ________________________________
            </div>
            <div style={{ textTransform: 'uppercase', fontSize: 10, color: '#555' }}>Prepared By</div>
          </div>
          <div style={{ textAlign: 'center', flex: 1 }}>
            <div style={{ borderTop: '1px solid #000', paddingTop: '6px', fontWeight: 'bold' }}>
              EDDIE C. MAAPE JR.
            </div>
            <div style={{ textTransform: 'uppercase', fontSize: 10, color: '#555' }}>Municipal Agriculturist</div>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 10, color: '#666', marginTop: '24px' }}>
          This is a system-generated document. For verification, contact the Municipal Agriculture Office, Opol, Misamis
          Oriental.
        </div>
      </section>
    </div>
  );
});

InventoryHistoryReport.displayName = 'InventoryHistoryReport';

export default InventoryHistoryReport;