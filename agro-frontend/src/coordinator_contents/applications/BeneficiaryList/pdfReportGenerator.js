/* eslint-disable consistent-return */
/* eslint-disable no-restricted-globals */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable no-alert */
import { format, isValid, parseISO } from 'date-fns';

/* ----------------- Utility Functions ------------------ */
const formatDate = (dateValue, formatString = 'MMM dd, yyyy') => {
  if (!dateValue) return 'N/A';
  let date;
  if (typeof dateValue === 'string') {
    date = parseISO(dateValue);
    if (!isValid(date)) date = new Date(dateValue);
  } else if (dateValue instanceof Date) date = dateValue;
  else return 'N/A';
  return isValid(date) ? format(date, formatString) : 'Invalid Date';
};

const formatFullName = (b) => {
  const parts = [b.lastName, b.firstName, b.middleName, b.suffixExtension].filter(Boolean);
  return parts.join(', ') || b.name || 'N/A';
};

const formatFullAddress = (b) => {
  const parts = [b.streetPurokBarangay, b.municipality, b.province].filter(Boolean);
  return parts.join(', ') || 'N/A';
};

const formatCommodities = (commodities) => {
  if (!commodities || !Array.isArray(commodities)) return 'N/A';
  return commodities
    .map(c => {
      const numberOfHeads = parseInt(c.numberOfHeads ?? 0);
      if (numberOfHeads > 0) {
        return `${c.name} – ${numberOfHeads} heads`;
      }
      let area = parseFloat(c.size_hectares ?? c.parcelArea ?? 0);
      if (isNaN(area)) area = 0;
      return `${c.name} – ${area.toFixed(2)} ha`;
    })
    .join(', ');
};

const formatFarmTypes = (farmTypes) => {
  if (!farmTypes || !Array.isArray(farmTypes)) return 'N/A';
  return farmTypes.map(ft => {
    if (!ft) return 'Unknown';
    const normalized = ft.toString().toLowerCase().trim();
    if (normalized.includes('irrigated')) return 'Irrigated';
    if (normalized.includes('upland')) return 'Rainfed Upland';
    if (normalized.includes('lowland')) return 'Rainfed Lowland';
    if (normalized.includes('rainfed')) return 'Rainfed';
    return ft.charAt(0).toUpperCase() + ft.slice(1).toLowerCase();
  }).join(', ');
};

/* ----------------- Sector Detection ------------------ */
const detectSectorFromBeneficiaries = (beneficiaries) => {
  const sectorCount = {
    rice: 0,
    corn: 0,
    hvc: 0,
    livestock: 0,
    fisheries: 0
  };

  beneficiaries.forEach(b => {
    if (b.commodities && Array.isArray(b.commodities)) {
      b.commodities.forEach(c => {
        const name = (c.name || '').toLowerCase();
        const category = (c.category || '').toLowerCase();
        
        if (name.includes('rice') || name.includes('palay') || category.includes('rice')) {
          sectorCount.rice++;
        } else if (name.includes('corn') || name.includes('mais') || category.includes('corn')) {
          sectorCount.corn++;
        } else if (category.includes('livestock') || category.includes('poultry') || 
                   name.includes('pig') || name.includes('cattle') || name.includes('chicken')) {
          sectorCount.livestock++;
        } else if (category.includes('fish') || category.includes('aqua') || 
                   name.includes('tilapia') || name.includes('bangus')) {
          sectorCount.fisheries++;
        } else if (category.includes('vegetable') || category.includes('fruit') || 
                   category.includes('high-value')) {
          sectorCount.hvc++;
        }
      });
    }
  });

  const maxSector = Object.entries(sectorCount).reduce((a, b) => a[1] > b[1] ? a : b);
  return maxSector[0];
};

const getSectorTitle = (sector) => {
  const titles = {
    rice: 'Rice',
    corn: 'Corn',
    hvc: 'High-Value Crops',
    livestock: 'Livestock',
    fisheries: 'Fisheries'
  };
  return titles[sector] || 'Agricultural';
};

/* ----------------- Statistics Calculation ------------------ */
const calculateSectorStats = (beneficiaries, sector) => {
  if (sector === 'livestock') {
    let totalHeads = 0;
    beneficiaries.forEach(b => {
      if (b.commodities && Array.isArray(b.commodities)) {
        b.commodities.forEach(c => {
          totalHeads += parseInt(c.numberOfHeads ?? 0);
        });
      }
    });
    return { totalHeads, unit: 'heads' };
  }

  // For all other sectors (rice, corn, hvc, fisheries)
  const totalFarmArea = beneficiaries.reduce((sum, b) => sum + (parseFloat(b.totalParcelArea) || 0), 0);
  
  if (sector === 'rice' || sector === 'corn') {
    const farmTypeData = {
      'Irrigated': { count: 0, area: 0 },
      'Rainfed Upland': { count: 0, area: 0 },
      'Rainfed Lowland': { count: 0, area: 0 },
    };

    beneficiaries.forEach(b => {
      const area = parseFloat(b.totalParcelArea) || 0;
      if (b.farmTypes && Array.isArray(b.farmTypes)) {
        const processed = new Set();
        b.farmTypes.forEach(ft => {
          const type = ft?.toString().toLowerCase().trim();
          if (!type) return;
          if (type.includes('irrigated') && !processed.has('irrigated')) {
            farmTypeData['Irrigated'].count++;
            farmTypeData['Irrigated'].area += area;
            processed.add('irrigated');
          } else if (type.includes('upland') && !processed.has('upland')) {
            farmTypeData['Rainfed Upland'].count++;
            farmTypeData['Rainfed Upland'].area += area;
            processed.add('upland');
          } else if (type.includes('lowland') && !processed.has('lowland')) {
            farmTypeData['Rainfed Lowland'].count++;
            farmTypeData['Rainfed Lowland'].area += area;
            processed.add('lowland');
          }
        });
      }
    });

    return { totalFarmArea, farmTypeData, unit: 'hectares' };
  }

  return { totalFarmArea, unit: 'hectares' };
};

/* ----------------- Report Generation ------------------ */
const generateCoordinatorReportHTML = (beneficiaries, options = {}) => {
  const { 
    title = 'RSBSA BENEFICIARIES REPORT',
    includeStats = true,
    coordinatorName = null,
    coordinatorSector = null,
    coordinatorDesignation = '',
    municipalAgriculturist = 'EDDIE C. MAAPE JR.',
    maDesignation = '',
    municipality = 'OPOL',
    province = 'MISAMIS ORIENTAL',
    daLogoUrl = null,
    municipalLogoUrl = null
  } = options;

  const reportDate = new Date();
  const reportId = `RSBSA-${format(reportDate, 'yyyyMMdd-HHmmss')}`;
  
  const sector = detectSectorFromBeneficiaries(beneficiaries);
  const sectorTitle = getSectorTitle(sector);
  
  // Use provided coordinator name or default
  const finalCoordinatorName = coordinatorName || 'JOHN PAUL CEASAR L. LACANDULA';
  
  // Use provided sector or detected sector for title
  const coordinatorTitle = coordinatorSector 
    ? `${coordinatorSector} Coordinator` 
    : `${sectorTitle} Coordinator`;

  const totalBeneficiaries = beneficiaries.length;
  const stats = calculateSectorStats(beneficiaries, sector);

  // Build logo HTML - use absolute URLs
  const baseUrl = window.location.origin;
  const daLogo = daLogoUrl || `${baseUrl}/static/images/logo/logo.png`;
  const municipalLogo = municipalLogoUrl || `${baseUrl}/static/images/logo/opol_logo.png`;

  const tableRows = beneficiaries.map((b, idx) => `
    <tr>
      <td class="center row-number">${idx + 1}</td>
      <td class="center code-cell">${b.systemGeneratedRsbaNumber || b.reference_code || 'N/A'}</td>
      <td class="center code-cell">${b.rsbsaNumber || b.rsbsa_number || 'Pending'}</td>
      <td class="name-cell">${formatFullName(b)}</td>
      <td class="address-cell">${formatFullAddress(b)}</td>
      <td class="center">${b.sex || 'N/A'}</td>
      <td class="center">${b.contactNo || 'N/A'}</td>
      <td class="commodity-cell">${formatCommodities(b.commodities)}</td>
      ${sector === 'rice' || sector === 'corn' ? `<td class="center">${formatFarmTypes(b.farmTypes)}</td>` : ''}
      <td class="center">${formatDate(b.createdAt)}</td>
    </tr>
  `).join('');

  let statsSection = '';
  if (includeStats) {
    if (sector === 'livestock') {
      statsSection = `
        <div class="stats-box">
          <h3>Summary Statistics</h3>
          <table class="stats-table">
            <tr>
              <th>Total Beneficiaries</th>
              <th>Total Number of Heads</th>
            </tr>
            <tr>
              <td class="center stats-value">${totalBeneficiaries}</td>
              <td class="center stats-value">${stats.totalHeads.toLocaleString()}</td>
            </tr>
          </table>
        </div>
      `;
    } else if (sector === 'rice' || sector === 'corn') {
      const farmTypeRows = Object.entries(stats.farmTypeData).map(([type, data]) => `
        <tr>
          <td class="farm-type-name">${type}</td>
          <td class="center">${data.count}</td>
          <td class="right">${data.area.toFixed(2)}</td>
        </tr>
      `).join('');

      const totalFarmTypeCount = Object.values(stats.farmTypeData).reduce((sum, d) => sum + d.count, 0);
      const totalFarmTypeArea = Object.values(stats.farmTypeData).reduce((sum, d) => sum + d.area, 0);

      statsSection = `
        <div class="stats-box">
          <h3>Summary Statistics</h3>
          <table class="stats-table">
            <tr>
              <th>Total Beneficiaries</th>
              <th>Total Farm Area (ha)</th>
            </tr>
            <tr>
              <td class="center stats-value">${totalBeneficiaries}</td>
              <td class="center stats-value">${stats.totalFarmArea.toFixed(2)}</td>
            </tr>
          </table>
          
          <h3 style="margin-top: 20px;">Farm Type Breakdown</h3>
          <table class="stats-table">
            <thead>
              <tr>
                <th>Farm Type</th>
                <th>No. of Beneficiaries</th>
                <th>Total Area (ha)</th>
              </tr>
            </thead>
            <tbody>
              ${farmTypeRows}
              <tr class="total-row">
                <td><strong>Overall Total</strong></td>
                <td class="center"><strong>${totalFarmTypeCount}</strong></td>
                <td class="right"><strong>${totalFarmTypeArea.toFixed(2)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else {
      statsSection = `
        <div class="stats-box">
          <h3>Summary Statistics</h3>
          <table class="stats-table">
            <tr>
              <th>Total Beneficiaries</th>
              <th>Total Farm Area (ha)</th>
            </tr>
            <tr>
              <td class="center stats-value">${totalBeneficiaries}</td>
              <td class="center stats-value">${stats.totalFarmArea.toFixed(2)}</td>
            </tr>
          </table>
        </div>
      `;
    }
  }

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        <style>
          @media print {
            @page { 
              size: legal landscape;
              margin: 0.5in; 
            }
            body { margin: 0; padding: 0; }
            .no-print { display: none; }
            .page-break { page-break-before: always; }
          }
          
          * { box-sizing: border-box; }
          
          body { 
            font-family: 'Times New Roman', Times, serif;
            font-size: 11px; 
            margin: 0;
            padding: 20px;
            background: #fff;
            color: #000;
          }
          
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px double #000;
            padding-bottom: 15px;
          }
          
          .header-logo {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 30px;
            margin-bottom: 15px;
          }
          
          .header-logo img {
            height: 80px;
            width: auto;
          }
          
          .header-text {
            text-align: center;
          }
          
          .header h1 {
            margin: 5px 0;
            font-size: 18px;
            font-weight: bold;
            text-transform: uppercase;
          }
          
          .header h2 {
            margin: 3px 0;
            font-size: 14px;
            font-weight: normal;
          }
          
          .header h3 {
            margin: 3px 0;
            font-size: 12px;
            font-weight: normal;
            font-style: italic;
          }
          
          .report-info {
            display: flex;
            justify-content: space-between;
            margin: 20px 0;
            padding: 10px;
            background: #f5f5f5;
            border: 1px solid #ddd;
          }
          
          .report-info-item {
            display: flex;
            flex-direction: column;
          }
          
          .report-info-item label {
            font-size: 9px;
            color: #666;
            text-transform: uppercase;
          }
          
          .report-info-item span {
            font-size: 11px;
            font-weight: bold;
          }
          
          table { 
            width: 100%; 
            border-collapse: collapse; 
            font-size: 9px; 
            margin-bottom: 20px;
            background: #fff;
          }
          
          th, td { 
            border: 1px solid #000; 
            padding: 5px 4px;
          }
          
          th { 
            background: #000;
            color: #fff;
            text-align: center;
            font-size: 9px;
            font-weight: bold;
            text-transform: uppercase;
          }
          
          tr:nth-child(even) { 
            background: #f9f9f9;
          }
          
          .center { text-align: center; }
          .right { text-align: right; }
          .row-number { font-weight: bold; color: #333; }
          .code-cell { font-family: 'Courier New', monospace; color: #0066cc; font-size: 8px; }
          .name-cell { font-weight: 600; font-size: 9px; }
          .address-cell, .commodity-cell { font-size: 8px; line-height: 1.2; }
          
          .stats-box {
            margin: 20px 0;
            padding: 15px;
            border: 2px solid #333;
            background: #f9f9f9;
          }
          
          .stats-box h3 {
            margin: 0 0 10px 0;
            font-size: 12px;
            text-transform: uppercase;
            border-bottom: 1px solid #333;
            padding-bottom: 5px;
          }
          
          .stats-table {
            margin: 0;
          }
          
          .stats-table th {
            background: #666;
            font-size: 10px;
          }
          
          .stats-value {
            font-size: 14px;
            font-weight: bold;
            color: #0066cc;
            padding: 10px;
          }
          
          .farm-type-name {
            font-weight: 600;
            padding-left: 10px;
          }
          
          .total-row {
            background: #4caf50 !important;
            color: #fff;
            font-weight: bold;
          }
          
          .total-row td {
            border-top: 2px solid #000;
          }
          
          .signatures {
            margin-top: 50px;
            display: flex;
            justify-content: space-between;
            padding: 0 50px;
          }
          
          .signature-block {
            text-align: center;
            flex: 1;
            margin: 0 20px;
          }
          
          .signature-block p {
            margin: 5px 0;
            font-size: 10px;
          }
          
          .signature-line {
            border-top: 1px solid #000;
            margin: 40px auto 5px;
            width: 80%;
          }
          
          .signature-name {
            font-weight: bold;
            font-size: 11px;
            text-transform: uppercase;
          }
          
          .signature-designation {
            font-size: 10px;
            font-style: italic;
          }
          
          .signature-title {
            font-size: 10px;
            font-weight: 600;
          }
          
          .footer {
            margin-top: 30px;
            padding-top: 10px;
            border-top: 1px solid #ccc;
            text-align: center;
            font-size: 8px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="header-logo">
            <img src="${daLogo}" alt="DA Logo" onerror="this.style.display='none'">
            <div class="header-text">
              <h3>Republic of the Philippines</h3>
              <h1>Department of Agriculture</h1>
              <h2>Municipal Agriculture Office</h2>
              <h2>${municipality}, ${province}</h2>
            </div>
            <img src="${municipalLogo}" alt="Municipal Logo" onerror="this.style.display='none'">
          </div>
          <h1 style="margin-top: 20px;">${title}</h1>
          <h3>${sectorTitle} Sector</h3>
        </div>
        
        <div class="report-info">
          <div class="report-info-item">
            <label>Document ID:</label>
            <span>${reportId}</span>
          </div>
          <div class="report-info-item">
            <label>Report Date:</label>
            <span>${formatDate(reportDate, 'MMMM dd, yyyy')}</span>
          </div>
          <div class="report-info-item">
            <label>Total Records:</label>
            <span>${totalBeneficiaries}</span>
          </div>
          <div class="report-info-item">
            <label>Sector:</label>
            <span>${sectorTitle}</span>
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th style="width: 30px;">NO.</th>
              <th style="width: 100px;">REFERENCE CODE</th>
              <th style="width: 100px;">RSBSA NUMBER</th>
              <th style="width: 150px;">FULL NAME</th>
              <th style="width: 180px;">ADDRESS</th>
              <th style="width: 40px;">SEX</th>
              <th style="width: 90px;">CONTACT</th>
              <th style="width: 150px;">${sector === 'livestock' ? 'LIVESTOCK / HEADS' : 'COMMODITY / AREA'}</th>
              ${sector === 'rice' || sector === 'corn' ? '<th style="width: 90px;">FARM TYPE</th>' : ''}
              <th style="width: 90px;">DATE ASSIGNED</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
        
        ${statsSection}
        
        <div class="signatures">
          <div class="signature-block">
            <p style="font-size: 10px; margin-bottom: 5px;">Submitted by:</p>
            <div class="signature-line"></div>
            <p class="signature-name">${finalCoordinatorName}${coordinatorDesignation ? ' ' + coordinatorDesignation : ''}</p>
            <p class="signature-title">${coordinatorTitle}</p>
          </div>
          
          <div class="signature-block">
            <p style="font-size: 10px; margin-bottom: 5px;">Noted by:</p>
            <div class="signature-line"></div>
            <p class="signature-name">${municipalAgriculturist}${maDesignation ? ' ' + maDesignation : ''}</p>
            <p class="signature-title">Municipal Agriculturist</p>
          </div>
        </div>
        
        <div class="footer">
          <p>This is a system-generated report from the RSBSA Management System</p>
          <p>Generated on: ${format(new Date(), 'MMMM dd, yyyy - hh:mm:ss a')}</p>
        </div>
      </body>
    </html>
  `;
};

/* ----------------- Export Functions ------------------ */
export const printDetailedReport = (beneficiaries, options = {}) => {
  if (!beneficiaries || !beneficiaries.length) return alert('No data available for printing');
  const htmlContent = generateCoordinatorReportHTML(beneficiaries, { ...options, includeStats: true });
  const win = window.open('', '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');
  if (!win) return alert('Please allow popups for this site to print reports');
  win.document.write(htmlContent);
  win.document.close();
  win.onload = () => { 
    setTimeout(() => { 
      win.focus(); 
      win.print(); 
    }, 500); 
  };
};

export const exportDetailedToPDF = (beneficiaries, options = {}) => {
  if (!beneficiaries || !beneficiaries.length) return alert('No data available for export');
  const htmlContent = generateCoordinatorReportHTML(beneficiaries, { ...options, includeStats: true });
  const win = window.open('', '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');
  if (!win) return alert('Please allow popups for this site to export reports');
  win.document.write(htmlContent);
  win.document.close();
  win.onload = () => { 
    setTimeout(() => { 
      win.focus(); 
      alert('Use Ctrl+P (Windows) or Cmd+P (Mac) and select "Save as PDF" to export this report'); 
    }, 500); 
  };
};

export default {
  printDetailedReport,
  exportDetailedToPDF,
  generateCoordinatorReportHTML
};