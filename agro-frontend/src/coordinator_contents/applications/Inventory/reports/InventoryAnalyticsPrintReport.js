/* eslint-disable no-unused-vars */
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

const InventoryAnalyticsPrintReport = ({ 
  stockLevels = [], 
  recentMovements = [], 
  summary = {},
  metrics = {},
  filters = {},
  damagedItems = []
}) => {
  const generatedAt = new Date();

  // Group stock levels by item
  const groupedItems = [];
  let currentItem = null;
  let currentBatches = [];

  stockLevels.forEach(row => {
    if (row.is_item_header) {
      if (currentItem) {
        groupedItems.push({
          header: currentItem,
          batches: currentBatches
        });
      }
      currentItem = row;
      currentBatches = [];
    } else if (row.is_batch_row) {
      currentBatches.push(row);
    } else if (row.is_item_total_row) {
      currentBatches.push(row);
    }
  });

  if (currentItem) {
    groupedItems.push({
      header: currentItem,
      batches: currentBatches
    });
  }

  // Calculate totals
  const totalBatches = stockLevels.filter(item => item.is_batch_row).length;
  const totalInventoryValue = stockLevels
    .filter(row => row.is_item_total_row)
    .reduce((sum, row) => sum + (row.total_value || 0), 0);

  // Calculate damage summary for each item
  const calculateDamageSummary = (itemName) => {
    const damageMovements = recentMovements.filter(movement => 
      movement.item === itemName && 
      movement.transaction_type === 'damage'
    );
    
    const totalDamaged = damageMovements.reduce((sum, movement) => {
      const qty = parseFloat(movement.quantity || 0);
      return sum + qty;
    }, 0);
    
    return {
      totalDamaged,
      count: damageMovements.length
    };
  };

  // Get damage quantity from batch data (from backend)
  const getBatchDamage = (batch) => {
    return parseFloat(batch.damage_quantity || 0);
  };

  // Calculate total damage across all items
  const totalDamaged = recentMovements
    .filter(movement => movement.transaction_type === 'damage')
    .reduce((sum, movement) => sum + parseFloat(movement.quantity || 0), 0);
  const damageCount = recentMovements.filter(m => m.transaction_type === 'damage').length;

  return (
    <div
      style={{
        padding: '24px',
        fontFamily: '"Times New Roman", Times, serif',
        maxWidth: '11in',
        margin: '0 auto',
        color: '#000',
        backgroundColor: '#fff'
      }}
    >
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 0.5in;
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
        table {
          page-break-inside: auto;
        }
        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
      `}</style>

      {/* Header */}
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
            <h1 style={{ fontSize: 18, margin: 0, textTransform: 'uppercase' }}>
              Municipal Agriculture Office
            </h1>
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
            letterSpacing: '2px',
            fontSize: 14
          }}
        >
          INVENTORY MOVEMENT ANALYTICS REPORT
        </div>
      </header>

      {/* Report Info */}
      <section style={{ marginBottom: '24px', fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          <div>
            <strong>Report Generated:</strong><br />
            {formatDate(generatedAt)} at {generatedAt.toLocaleTimeString('en-PH', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
          <div>
            <strong>Total Items:</strong> {groupedItems.length}<br />
            <strong>Total Batches:</strong> {totalBatches}
          </div>
        </div>
      </section>

      {/* Summary Metrics */}
      <section style={{ marginBottom: '24px' }}>
        <h2 style={{ 
          fontSize: 13, 
          fontWeight: 'bold', 
          marginBottom: '12px',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          Summary Metrics
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, border: '1px solid #000' }}>
          <thead>
            <tr>
              <th style={{ 
                backgroundColor: '#000',
                color: '#fff',
                border: '1px solid #000', 
                padding: '8px', 
                textAlign: 'left',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Metric
              </th>
              <th style={{ 
                backgroundColor: '#000',
                color: '#fff',
                border: '1px solid #000', 
                padding: '8px', 
                textAlign: 'right',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>Total Inventory Value</td>
              <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right', fontWeight: 'bold' }}>
                {formatCurrency(totalInventoryValue)}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>Active Batches (In Stock)</td>
              <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right' }}>
                {metrics.activeBatches || 0}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>Low Stock Batches</td>
              <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right' }}>
                {metrics.lowStockBatches || 0}
              </td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #ccc', padding: '8px' }}>Out of Stock Batches</td>
              <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right' }}>
                {metrics.outOfStockBatches || 0}
              </td>
            </tr>
            {totalDamaged > 0 && (
              <tr>
                <td style={{ border: '1px solid #ccc', padding: '8px', color: '#dc2626', fontWeight: 'bold' }}>Total Damaged Items</td>
                <td style={{ border: '1px solid #ccc', padding: '8px', textAlign: 'right', color: '#dc2626', fontWeight: 'bold' }}>
                  {formatQuantity(totalDamaged)} ({damageCount} record{damageCount !== 1 ? 's' : ''})
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Stock Levels by Item & Batch */}
      <section style={{ marginBottom: '24px' }}>
        <h2 style={{ 
          fontSize: 13, 
          fontWeight: 'bold', 
          marginBottom: '12px',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          Stock Levels by Item & Batch
        </h2>

        {groupedItems.map((group, groupIndex) => {
          const totalRow = group.batches.find(b => b.is_item_total_row);
          const batchRows = group.batches.filter(b => b.is_batch_row);

          return (
            <div key={groupIndex} style={{ marginBottom: '20px', pageBreakInside: 'avoid' }}>
              {/* Item Header */}
              <div style={{ 
                border: '1px solid #ccc',
                backgroundColor: '#f3f4f6',
                padding: '10px 12px', 
                fontWeight: 'bold',
                fontSize: 12,
                marginBottom: '4px',
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span>{group.header.item_name} ({group.header.item_code}) - {group.header.category}</span>
                <span>{group.header.batch_count} batches</span>
              </div>

              {/* Batch Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: '8px', border: '1px solid #000' }}>
                <thead>
                  <tr>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'left',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Batch
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'left',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Location
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'left',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Source
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Received
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Expiry
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'right',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Stock In
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'right',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Stock Out
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'right',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Balance
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'right',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Damage
                    </th>
                    <th style={{ 
                      backgroundColor: '#000',
                      color: '#fff',
                      border: '1px solid #000', 
                      padding: '6px', 
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {batchRows.map((batch, batchIndex) => {
                    const damageQty = getBatchDamage(batch);
                    const hasDamage = damageQty > 0;
                    return (
                      <tr key={batchIndex}>
                        <td style={{ border: '1px solid #ccc', padding: '6px' }}>
                          {batch.batch_number || '—'}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px' }}>
                          {batch.location || '—'}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px' }}>
                          {batch.source || batch.source_type || '—'}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'center' }}>
                          {batch.date_received || batch.received_date ? formatDate(batch.date_received || batch.received_date) : '—'}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'center' }}>
                          {batch.expiry_date ? formatDate(batch.expiry_date) : '—'}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                          {formatQuantity(batch.stock_in || batch.total_in)} {batch.unit || ''}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right' }}>
                          {formatQuantity(batch.stock_out || batch.total_out)} {batch.unit || ''}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'right', fontWeight: 'bold' }}>
                          {formatQuantity(batch.current_balance)} {batch.unit || ''}
                        </td>
                        <td style={{ 
                          border: '1px solid #ccc', 
                          padding: '6px', 
                          textAlign: 'right',
                          color: hasDamage ? '#dc2626' : '#666',
                          fontWeight: hasDamage ? 'bold' : 'normal'
                        }}>
                          {hasDamage ? formatQuantity(damageQty) : '0.00'} {batch.unit || ''}
                        </td>
                        <td style={{ border: '1px solid #ccc', padding: '6px', textAlign: 'center' }}>
                          <span style={{ 
                            display: 'inline-block',
                            padding: '2px 8px',
                            fontSize: 10,
                            fontWeight: 'bold',
                            borderRadius: '3px',
                            backgroundColor: batch.status === 'in_stock' ? '#d4edda' : batch.status === 'low_stock' ? '#fff3cd' : '#f8d7da',
                            color: batch.status === 'in_stock' ? '#155724' : batch.status === 'low_stock' ? '#856404' : '#721c24'
                          }}>
                            {batch.status === 'in_stock' ? 'IN STOCK' : batch.status === 'low_stock' ? 'LOW STOCK' : 'OUT OF STOCK'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {totalRow && (
                    <>
                      {(() => {
                        // Get total damage from backend data
                        const totalDamage = parseFloat(totalRow.damage_quantity || 0);
                        
                        return (
                          <tr style={{ backgroundColor: '#f9fafb', fontWeight: 'bold' }}>
                            <td colSpan="5" style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>
                              {totalRow.batch_number || 'ITEM TOTAL:'}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>
                              {formatQuantity(totalRow.stock_in || totalRow.total_in)} {totalRow.unit || ''}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>
                              {formatQuantity(totalRow.stock_out || totalRow.total_out)} {totalRow.unit || ''}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>
                              {formatQuantity(totalRow.current_balance || totalRow.total_balance)} {totalRow.unit || ''}
                            </td>
                            <td style={{ 
                              border: '1px solid #000', 
                              padding: '6px', 
                              textAlign: 'right',
                              color: totalDamage > 0 ? '#dc2626' : '#666',
                              fontWeight: 'bold'
                            }}>
                              {totalDamage > 0 ? formatQuantity(totalDamage) : '0.00'} {totalRow.unit || ''}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>
                              {formatCurrency(totalRow.total_value || 0)}
                            </td>
                          </tr>
                        );
                      })()}
                      {(() => {
                        const damageSummary = calculateDamageSummary(group.header.item_name);
                        if (damageSummary.totalDamaged > 0 || damageSummary.count > 0) {
                          return (
                            <tr style={{ backgroundColor: '#fee2e2', fontWeight: 'bold' }}>
                              <td colSpan="5" style={{ border: '1px solid #dc2626', padding: '6px', color: '#dc2626' }}>
                                DAMAGE SUMMARY ({damageSummary.count} record{damageSummary.count !== 1 ? 's' : ''})
                              </td>
                              <td colSpan="2" style={{ border: '1px solid #dc2626', padding: '6px' }} />
                              <td style={{ border: '1px solid #dc2626', padding: '6px' }} />
                              <td style={{ border: '1px solid #dc2626', padding: '6px', textAlign: 'right', color: '#dc2626' }}>
                                {formatQuantity(damageSummary.totalDamaged)} {totalRow.unit || ''} (Not restored)
                              </td>
                              <td style={{ border: '1px solid #dc2626', padding: '6px', textAlign: 'right', color: '#dc2626' }}>
                                {formatCurrency(0)}
                              </td>
                            </tr>
                          );
                        }
                        return null;
                      })()}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          );
        })}
      </section>

      {/* Footer */}
      <footer style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid #ccc' }}>
        <div style={{ fontSize: 11, color: '#666', textAlign: 'center' }}>
          <p style={{ margin: '4px 0' }}>Municipal Agriculture Office - Opol, Misamis Oriental</p>
          <p style={{ margin: '4px 0' }}>This is a system-generated report. No signature required.</p>
        </div>
      </footer>
    </div>
  );
};

export default InventoryAnalyticsPrintReport;