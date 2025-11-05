/* eslint-disable no-alert */
/* eslint-disable no-unused-vars */
/**
 * Advanced Print System for Service Event Reports - MULTI-ITEM VERSION
 * ✅ FIXED: Beneficiary name extraction now follows correct relationship chain
 * Professional, formal design with proper alignment and formatting
 * Supports both registered beneficiaries and community participants
 */

export const printServiceEventReport = (eventData, options = {}) => {
  const {
    title = 'Service Event Completion Report',
    municipalAgriculturist = 'EDDIE C. MAAPE JR.',
    closeAfterPrint = true,
    showCancelled = true,
    showSignatures = true
  } = options;

  if (!eventData) {
    console.error('No event data provided for printing');
    return;
  }

  console.log('🖨️ Print Data:', eventData);

  // Process all participants data (both registered and community)
  const processedData = processAllParticipantsData(eventData);
  
  // Generate HTML content
  const htmlContent = generateReportHTML(eventData, processedData, {
    title,
    municipalAgriculturist,
    showCancelled,
    showSignatures
  });

  // Open print window
  const printWindow = window.open('', '_blank', 'width=1000,height=800');
  
  if (!printWindow) {
    alert('Please allow popups to print the report');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();

  // Auto print after content loads
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
      if (closeAfterPrint) {
        printWindow.close();
      }
    }, 1000);
  };
};

// ✅ NEW: Parse service_item JSON safely
const parseServiceItems = (serviceItem) => {
  if (!serviceItem) return [];
  
  // If it's already an array, return it
  if (Array.isArray(serviceItem)) return serviceItem;
  
  // If it's a JSON string, parse it
  if (typeof serviceItem === 'string') {
    try {
      const parsed = JSON.parse(serviceItem);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('Failed to parse service_item JSON:', e);
      return [];
    }
  }
  
  return [];
};

// UPDATED: Process both registered beneficiaries and community participants
const processAllParticipantsData = (eventData) => {
  console.log('🔄 Processing all participants:', {
    beneficiaries: eventData.beneficiaries,
    communityParticipants: eventData.service_aggregates
  });
  
  const beneficiaries = eventData.beneficiaries || [];
  const communityParticipants = eventData.service_aggregates || [];
  
  // Process registered beneficiaries
  const processedBeneficiaries = processBeneficiaries(beneficiaries, eventData, 'registered');
  
  // Process community participants
  const processedCommunity = processCommunityParticipants(communityParticipants, eventData, 'community');
  
  // Combine all participants
  const allParticipants = [...processedBeneficiaries, ...processedCommunity];
  
  if (allParticipants.length === 0) {
    console.warn('⚠️ No participants found in event data');
    return {
      all: [],
      provided: [],
      cancelled: [],
      registered: [],
      community: [],
      stats: { 
        totalParticipants: 0, 
        registeredCount: 0,
        communityCount: 0,
        providedCount: 0, 
        cancelledCount: 0, 
        totalQuantity: 0, 
        totalAllocation: 0 
      }
    };
  }
  
  // Separate by status
  const provided = allParticipants.filter(entry => 
    entry.items.some(item => item.status === 'provided')
  );
  
  const cancelled = allParticipants.filter(entry => 
    entry.items.some(item => item.status === 'cancelled')
  );

  const registered = allParticipants.filter(entry => entry.type === 'registered');
  const community = allParticipants.filter(entry => entry.type === 'community');

  console.log('📊 Processed participants:', {
    total: allParticipants.length,
    provided: provided.length,
    cancelled: cancelled.length,
    registered: registered.length,
    community: community.length
  });

  return {
    all: allParticipants,
    provided,
    cancelled,
    registered,
    community,
    stats: calculateStats(allParticipants, eventData)
  };
};

// ✅ FIXED: Process registered beneficiaries with correct relationship chain
const processBeneficiaries = (beneficiaries, eventData, type) => {
  const grouped = beneficiaries.reduce((acc, ben) => {
    const key = ben.beneficiary_id || ben.id || `temp-${Math.random()}`;
    
    if (!acc[key]) {
      acc[key] = {
        id: key,
        type: type,
        person: ben, // Store the entire beneficiary object
        items: []
      };
    }
    
    acc[key].items.push({
      id: ben.id,
      itemName: getItemName(ben, eventData),
      species: ben.species || ben.breed || 'Not Specified',
      quantity: ben.quantity || 0,
      status: ben.status || 'pending',
      remarks: ben.remarks || '',
      quantityUsed: getQuantityUsed(ben, eventData),
      stockUnit: getStockUnit(ben, eventData)
    });
    
    return acc;
  }, {});

  return Object.values(grouped);
};

// ✅ UPDATED: Process community participants with multiple service items
const processCommunityParticipants = (communityParticipants, eventData, type) => {
  const grouped = communityParticipants.reduce((acc, participant) => {
    const key = participant.id || `temp-${Math.random()}`;
    
    if (!acc[key]) {
      acc[key] = {
        id: key,
        type: type,
        person: participant,
        items: []
      };
    }
    
    // ✅ NEW: Parse service_item array
    const serviceItemsArray = parseServiceItems(participant.service_item);
    
    console.log('🔍 Parsed service items for print:', participant.owner_name, serviceItemsArray);
    
    if (serviceItemsArray.length > 0) {
      // Multiple service items - create separate entries for each
      serviceItemsArray.forEach((serviceItem, index) => {
        acc[key].items.push({
          id: `${participant.id}-item-${index}`,
          itemName: serviceItem.item_name || 'Service Item',
          species: participant.target_category || 'Not Specified',
          quantity: serviceItem.quantity || 0,
          status: participant.status || 'pending',
          remarks: serviceItem.remarks || participant.remarks || '',
          quantityUsed: serviceItem.quantity || 0,
          stockUnit: serviceItem.unit || 'units',
          isMultiItem: true,
          itemIndex: index,
          totalItems: serviceItemsArray.length
        });
      });
    } else {
      // Fallback for old format or single item
      acc[key].items.push({
        id: participant.id,
        itemName: getCommunityItemName(participant, eventData),
        species: participant.target_category || 'Not Specified',
        quantity: participant.quantity || 0,
        status: participant.status || 'pending',
        remarks: participant.remarks || '',
        quantityUsed: getCommunityQuantityUsed(participant, eventData),
        stockUnit: getCommunityStockUnit(participant, eventData),
        isMultiItem: false
      });
    }
    
    return acc;
  }, {});

  return Object.values(grouped);
};

// Helper functions for community participants
const getCommunityItemName = (participant, eventData) => {
  if (participant.service_item) {
    const items = parseServiceItems(participant.service_item);
    if (items.length > 0 && items[0].item_name) {
      return items[0].item_name;
    }
    if (typeof participant.service_item === 'string' && !participant.service_item.startsWith('[')) {
      return participant.service_item;
    }
  }
  if (participant.item_name) return participant.item_name;
  if (eventData.catalog?.name) return eventData.catalog.name;
  if (eventData.stocks && eventData.stocks.length > 0) {
    return eventData.stocks[0]?.inventory?.item_name || 'Service Item';
  }
  return 'Service Item';
};

const getCommunityQuantityUsed = (participant, eventData) => {
  if (participant.quantity_used) return parseFloat(participant.quantity_used);
  return parseFloat(participant.quantity) || 0;
};

const getCommunityStockUnit = (participant, eventData) => {
  if (participant.unit) return participant.unit;
  if (eventData.stocks && eventData.stocks.length > 0) {
    return eventData.stocks[0]?.inventory?.unit || 'units';
  }
  return eventData.catalog?.unit || 'units';
};

// Keep existing helper functions
const getItemName = (ben, eventData) => {
  if (ben.stock?.inventory?.item_name) return ben.stock.inventory.item_name;
  if (ben.item_name) return ben.item_name;
  if (eventData.catalog?.name) return eventData.catalog.name;
  if (eventData.stocks && eventData.stocks.length > 0) {
    return eventData.stocks[0]?.inventory?.item_name || 'Service Item';
  }
  return 'Service Item';
};

const getQuantityUsed = (ben, eventData) => {
  if (ben.stock?.pivot?.quantity_used) return parseFloat(ben.stock.pivot.quantity_used);
  if (ben.stock?.quantity_used) return parseFloat(ben.stock.quantity_used);
  
  if (eventData.stocks && eventData.stocks.length > 0) {
    const stock = eventData.stocks[0];
    if (stock.pivot?.quantity_used) return parseFloat(stock.pivot.quantity_used);
    if (stock.quantity_used) return parseFloat(stock.quantity_used);
  }
  
  return parseFloat(ben.quantity) || 0;
};

const getStockUnit = (ben, eventData) => {
  if (ben.stock?.inventory?.unit) return ben.stock.inventory.unit;
  if (eventData.stocks && eventData.stocks.length > 0) {
    return eventData.stocks[0]?.inventory?.unit || 'units';
  }
  return eventData.catalog?.unit || 'units';
};

// Calculate stats for both types
const calculateStats = (allParticipants, eventData) => {
  const totalParticipants = allParticipants.length;
  const registeredCount = allParticipants.filter(p => p.type === 'registered').length;
  const communityCount = allParticipants.filter(p => p.type === 'community').length;
  
  const providedCount = allParticipants.filter(entry => 
    entry.items.some(item => item.status === 'provided')
  ).length;
  
  const cancelledCount = allParticipants.filter(entry => 
    entry.items.some(item => item.status === 'cancelled')
  ).length;
  
  const totalQuantity = allParticipants.reduce((sum, entry) => {
    return sum + entry.items.reduce((itemSum, item) => {
      return itemSum + (parseFloat(item.quantity) || 0);
    }, 0);
  }, 0);    

  const totalAllocation = allParticipants.reduce((sum, entry) => {
    return sum + entry.items.reduce((itemSum, item) => {
      return itemSum + (parseFloat(item.quantityUsed) || 0);
    }, 0);
  }, 0);

  return {
    totalParticipants,
    registeredCount,
    communityCount,
    providedCount,
    cancelledCount,
    totalQuantity,
    totalAllocation
  };
};

// ✅ UPDATED: Generate dynamic participants table with multi-item badge
const generateParticipantsTable = (participants, eventData, type) => {
  const title = type === 'provided' ? 'Participants Served' : 'Cancelled Items';
  const headerClass = type === 'provided' ? 'table-header-success' : 'table-header-danger';
  
  return `
    <div class="table-section">
      <div class="section-title">${title}</div>
      <table class="participants-table">
        <thead class="${headerClass}">
          <tr>
            <th style="width: 4%">No.</th>
            <th style="width: 16%">Participant Name</th>
            <th style="width: 13%">ID Number</th>
            <th style="width: 10%">Location</th>
            <th style="width: 10%">Contact</th>
            <th style="width: 12%">Item/Service</th>
            <th style="width: 9%">Species/Type</th>
            <th style="width: 7%">Quantity</th>
            <th style="width: 7%">Allocation</th>
            <th style="width: 12%">Remarks</th>
          </tr>
        </thead>
        <tbody>
          ${generateTableRows(participants, eventData, type)}
        </tbody>
      </table>
    </div>
  `;
};

// ✅ UPDATED: Generate table rows with multi-item indicator
const generateTableRows = (participants, eventData, type) => {
  if (participants.length === 0) {
    return `
      <tr>
        <td colspan="10" class="no-data">No ${type} participants</td>
      </tr>
    `;
  }

  let rowIndex = 1;
  return participants.map(entry => {
    const relevantItems = entry.items.filter(item => 
      type === 'provided' ? item.status === 'provided' : item.status === 'cancelled'
    );
    
    if (relevantItems.length === 0) return '';
    
    return relevantItems.map((item, itemIndex) => `
      <tr class="table-row">
        ${itemIndex === 0 ? `
          <td rowspan="${relevantItems.length}" class="row-number">${rowIndex++}</td>
          <td rowspan="${relevantItems.length}" class="participant-name">
            ${getParticipantName(entry.person, entry.type)}
            ${relevantItems.length > 1 ? '<div class="multi-item-badge">Multiple Items</div>' : ''}
          </td>
          <td rowspan="${relevantItems.length}" class="id-number">
            ${getParticipantId(entry.person, entry.type)}
          </td>
          <td rowspan="${relevantItems.length}" class="location">
            ${getParticipantLocation(entry.person, entry.type)}
          </td>
          <td rowspan="${relevantItems.length}" class="contact">
            ${getParticipantContact(entry.person, entry.type)}
          </td>
        ` : ''}
        <td class="item-name">
          ${item.itemName}
        </td>
        <td class="species">${item.species}</td>
        <td class="quantity">${formatQuantityForDisplay(item.quantity, eventData.catalog)}</td>
        <td class="allocation">
          ${item.quantityUsed ? `${item.quantityUsed.toLocaleString()} ${item.stockUnit}` : 'N/A'}
        </td>
        <td class="remarks">${item.remarks || '-'}</td>
      </tr>
    `).join('');
  }).join('');
};

// ✅ FIXED: Dynamic participant info functions with correct relationship chain
const getParticipantName = (person, type) => {
  if (type === 'registered') {
    return getBeneficiaryName(person);
  } 
  return person.owner_name || 'N/A';
};

const getParticipantId = (person, type) => {
  if (type === 'registered') {
    return getRSBSANumber(person);
  } 
  return 'Community';
};

const getParticipantLocation = (person, type) => {
  if (type === 'registered') {
    return getBeneficiaryBarangay(person);
  } 
  return 'Community';
};

const getParticipantContact = (person, type) => {
  if (type === 'registered') {
    return getBeneficiaryContact(person);
  } 
  return person.owner_contact || 'N/A';
};

// ✅ FIXED: Beneficiary helper functions following correct relationship chain
// beneficiary → enrollment → beneficiary_detail → user
const getBeneficiaryName = (beneficiary) => {
  if (!beneficiary) return 'N/A';
  
  console.log('🔍 Getting name from beneficiary:', beneficiary);
  
  // Follow the relationship chain: enrollment → beneficiary_detail → user
  const enrollment = beneficiary.enrollment;
  const beneficiaryDetail = enrollment?.beneficiary_detail;
  const user = beneficiaryDetail?.user;
  
  if (user) {
    const { fname, mname, lname } = user;
    const fullName = `${fname || ''} ${mname || ''} ${lname || ''}`.trim();
    console.log('✅ Found name from user:', fullName);
    return fullName || 'N/A';
  }
  
  console.warn('⚠️ Could not find user in relationship chain');
  return 'Unknown Beneficiary';
};

const getBeneficiaryBarangay = (beneficiary) => {
  if (!beneficiary) return 'N/A';
  
  // Get barangay from beneficiary_detail
  const enrollment = beneficiary.enrollment;
  const beneficiaryDetail = enrollment?.beneficiary_detail;
  
  return beneficiaryDetail?.barangay || 'N/A';
};

const getBeneficiaryContact = (beneficiary) => {
  if (!beneficiary) return 'N/A';
  
  // Get contact from user or beneficiary_detail
  const enrollment = beneficiary.enrollment;
  const beneficiaryDetail = enrollment?.beneficiary_detail;
  const user = beneficiaryDetail?.user;
  
  return user?.contact_number || beneficiaryDetail?.contact_number || 'N/A';
};

const getRSBSANumber = (beneficiary) => {
  if (!beneficiary) return 'Not Available';
  
  // Get RSBSA from beneficiary_detail or enrollment
  const enrollment = beneficiary.enrollment;
  const beneficiaryDetail = enrollment?.beneficiary_detail;
  
  return (
    beneficiaryDetail?.rsbsa_number || 
    enrollment?.application_reference_code ||
    'Not Available'
  );
};

// Generate complete HTML report
const generateReportHTML = (eventData, processedData, options) => {
  const timestamp = new Date().toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit', 
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${options.title}</title>
      ${getReportStyles()}
    </head>
    <body>
      <div class="print-timestamp">${timestamp}</div>
      
      <div class="report-container">
        ${generateHeader(eventData, options)}
        ${generateEventDetails(eventData, processedData)}
        ${generateSummaryCards(processedData, eventData)}
        ${generateParticipantsTable(processedData.provided, eventData, 'provided')}
        ${processedData.cancelled.length > 0 && options.showCancelled ? 
          generateParticipantsTable(processedData.cancelled, eventData, 'cancelled') : ''}
        ${generateEventRemarks(eventData)}
        ${options.showSignatures ? generateSignatures(eventData, options) : ''}
        ${generateFooter()}
      </div>
    </body>
    </html>
  `;
};

// Generate summary cards with simplified metrics
const generateSummaryCards = (processedData, eventData) => `
  <div class="summary-section">
    <div class="section-title">Summary Statistics</div>
    <div class="summary-grid-simple">
      <div class="summary-card">
        <div class="card-value">${processedData.stats.totalParticipants}</div>
        <div class="card-label">Total Participants</div>
      </div>
      <div class="summary-card">
        <div class="card-value">${processedData.stats.providedCount}</div>
        <div class="card-label">Participants Served</div>
      </div>
      <div class="summary-card">
        <div class="card-value">${formatQuantityForDisplay(processedData.stats.totalQuantity, eventData.catalog)}</div>
        <div class="card-label">Total ${getQuantityLabel(eventData.catalog)}</div>
      </div>
      <div class="summary-card">
        <div class="card-value">${processedData.stats.totalAllocation.toLocaleString()}</div>
        <div class="card-label">Items Allocated</div>
      </div>
    </div>
  </div>
`;

// Generate event details with participant breakdown
const generateEventDetails = (eventData, processedData) => `
  <div class="event-details-section">
    <div class="details-grid">
      <div class="detail-item">
        <span class="detail-label">Location:</span>
        <span class="detail-value">Barangay ${eventData.barangay || 'N/A'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Service Date:</span>
        <span class="detail-value">${formatDate(eventData.service_date)}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Sector:</span>
        <span class="detail-value">${eventData.catalog?.sector?.sector_name || 'N/A'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Event Type:</span>
        <span class="detail-value">${getEventTypeLabel(eventData.event_type)}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Total Participants:</span>
        <span class="detail-value">${processedData.stats.providedCount}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Coordinator:</span>
        <span class="detail-value">${getCoordinatorName(eventData)}</span>
      </div>
    </div>
  </div>
`;

// Get event type label
const getEventTypeLabel = (eventType) => {
  switch (eventType) {
    case 'registered':
      return 'Registered Beneficiaries Only';
    case 'community':
      return 'Community Participants Only';
    case 'mixed':
      return 'Mixed Event (Registered + Community)';
    default:
      return 'Standard Event';
  }
};

// Helper functions
const getCoordinatorName = (eventData) => {
  if (!eventData.coordinator) return 'Event Coordinator';
  const { fname, mname, lname } = eventData.coordinator;
  return `${fname || ''} ${mname || ''} ${lname || ''}`.trim() || 'Event Coordinator';
};

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const getQuantityLabel = (catalog) => {
  if (!catalog) return 'Quantity';
  
  const sectorId = catalog.sector_id || catalog.sector?.id;
  
  switch (sectorId) {
    case 5: return 'Heads';
    case 4: return 'Pieces/Fingerlings';
    case 1:
    case 2: return 'Hectares';
    case 3: return 'Area/Units';
    default: return catalog.unit || 'Quantity';
  }
};

const formatQuantityForDisplay = (quantity, catalog) => {
  const num = parseFloat(quantity) || 0;
  const sectorId = catalog?.sector_id || catalog?.sector?.id;
  
  if (sectorId === 1 || sectorId === 2 || sectorId === 3) {
    return num.toFixed(2);
  }
  
  return Math.round(num).toString();
};

const generateHeader = (eventData, options) => {
  // Determine program name based on service catalog
  const programName = getProgramName(eventData);
  
  return `
    <div class="report-header">
      <div class="header-layout">
        <div class="logo-section logo-left">
          <img src="/static/images/logo/logo.png" alt="Philippines Logo" class="header-logo header-logo-left">
        </div>
        
        <div class="header-text-section">
          <div class="header-line">REPUBLIC OF THE PHILIPPINES</div>
          <div class="header-line">PROVINCE OF MISAMIS ORIENTAL</div>
          <div class="header-line">MUNICIPALITY OF OPOL</div>
          <div class="header-line">MUNICIPAL AGRICULTURE OFFICE</div>
        </div>
        
        <div class="logo-section logo-right">
          <img src="/static/images/logo/opol_logo.png" alt="Opol Logo" class="header-logo header-logo-right">
        </div>
      </div>
      
      <div class="header-divider"></div>
      
      ${programName ? `<div class="program-title">${programName}</div>` : ''}
      
      <div class="title-section">
        <div class="main-title">${options.title}</div>
        <div class="sub-title">${eventData.catalog?.name || 'Service Event'}</div>
      </div>
    </div>
  `;
};

// Helper function to determine program name based on service catalog
const getProgramName = (eventData) => {
  const catalogName = eventData.catalog?.name?.toLowerCase() || '';
  const sectorName = eventData.catalog?.sector?.sector_name?.toLowerCase() || '';
  const sectorId = eventData.catalog?.sector_id || eventData.catalog?.sector?.id;
  
  // Livestock Sector Programs
  if (sectorId === 5 || sectorName.includes('livestock')) {
    if (catalogName.includes('artificial insemination') || catalogName.includes('ai')) {
      return 'UNIFIED NATIONAL ARTIFICIAL INSEMINATION PROGRAM';
    }
    if (catalogName.includes('breed') || catalogName.includes('breeding')) {
      return 'LIVESTOCK BREEDING PROGRAM';
    }
    if (catalogName.includes('dispersal')) {
      return 'LIVESTOCK DISPERSAL PROGRAM';
    }
  }
  
  // Rice Sector Programs
  if (sectorId === 1 || sectorName.includes('rice')) {
    if (catalogName.includes('seed')) {
      return 'RICE SEED PRODUCTION PROGRAM';
    }
    if (catalogName.includes('hybrid')) {
      return 'HYBRID RICE PROGRAM';
    }
  }
  
  // Corn Sector Programs
  if (sectorId === 2 || sectorName.includes('corn')) {
    if (catalogName.includes('seed')) {
      return 'CORN PRODUCTION PROGRAM';
    }
  }
  
  // High Value Crops Programs
  if (sectorId === 3 || sectorName.includes('high value')) {
    return 'HIGH VALUE CROPS DEVELOPMENT PROGRAM';
  }
  
  // Fisheries Programs
  if (sectorId === 4 || sectorName.includes('fish')) {
    if (catalogName.includes('fingerling')) {
      return 'FISH FINGERLING DISTRIBUTION PROGRAM';
    }
    if (catalogName.includes('aquaculture')) {
      return 'AQUACULTURE DEVELOPMENT PROGRAM';
    }
    return 'FISHERIES DEVELOPMENT PROGRAM';
  }
  
  // Default: no specific program name
  return null;
};

const generateSignatures = (eventData, options) => `
  <div class="signatures-section">
    <div class="signature-grid">
      <div class="signature-box">
        <div class="signature-label">Prepared by:</div>
        <div class="signature-line"></div>
        <div class="signature-name">${getCoordinatorName(eventData)}</div>
        <div class="signature-title">Coordinator</div>
      </div>
      <div class="signature-box">
        <div class="signature-label">Noted by:</div>
        <div class="signature-line"></div>
        <div class="signature-name">${options.municipalAgriculturist}</div>
        <div class="signature-title">Municipal Agriculturist</div>
      </div>
    </div>
  </div>
`;

const generateEventRemarks = (eventData) => {
  if (!eventData.remarks) return '';
  
  return `
    <div class="remarks-section">
      <div class="section-title">Event Remarks</div>
      <div class="remarks-content">${eventData.remarks}</div>
    </div>
  `;
};

const generateFooter = () => `
  <div class="report-footer">
    <div class="footer-divider"></div>
    <div class="footer-text">
      This is a system-generated report from the Municipal Agriculture Office Management System
    </div>
  </div>
`;

// ✅ UPDATED: Enhanced CSS styles with multi-item support
const getReportStyles = () => `
  <style>
    /* ===== RESET AND BASE ===== */
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    body {
      font-family: 'Times New Roman', 'Segoe UI', 'Roboto', serif;
      background: white;
      color: #333;
      line-height: 1.6;
      font-size: 12pt;
    }

    /* ===== PAGE SETTINGS ===== */
    @page {
      size: A4;
      margin: 15mm;
    }

    /* ===== MAIN CONTAINER ===== */
    .report-container {
      max-width: 100%;
      margin: 0 auto;
      background: white;
      padding: 0;
    }

    .print-timestamp {
      text-align: right;
      font-size: 9pt;
      color: #666;
      margin-bottom: 10px;
    }

    /* ===== HEADER SECTION ===== */
    .report-header {
      margin-bottom: 25px;
      page-break-inside: avoid;
    }

    .header-layout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 15px;
    }

    .logo-section {
      flex: 0 0 80px;
      text-align: center;
    }

    .header-logo {
      object-fit: contain;
      display: block;
      margin: 0 auto;
    }

    .header-logo-left {
      width: 230px !important;
      height: 200px !important;
    }

    .header-logo-right {
      width: 160px !important;
      height: 160px !important;
    }

    .header-text-section {
      flex: 1;
      text-align: center;
      padding: 0 20px;
    }

    .header-line {
      font-size: 14pt;
      font-weight: 700;
      line-height: 1.4;
      margin: 3px 0;
      color: #000;
    }

    .header-divider {
      border: none;
      border-top: 3px solid #000;
      margin: 15px 0;
    }

    .title-section {
      text-align: center;
      margin: 20px 0;
    }

    .main-title {
      background: #000;
      color: white;
      padding: 12pt;
      font-size: 18pt;
      font-weight: 700;
      letter-spacing: 1pt;
      margin-bottom: 10px;
    }

    .sub-title {
      font-size: 16pt;
      color: #333;
      font-weight: 700;
    }

    /* ===== PROGRAM TITLE ===== */
    .program-title {
      text-align: center;
      font-size: 14pt;
      font-weight: 700;
      color: #000;
      margin: 15px 0;
      letter-spacing: 1pt;
      text-transform: uppercase;
      padding: 10px 20px;
      background: #f0f0f0;
      border: 2px solid #000;
    }

    /* ===== EVENT DETAILS ===== */
    .event-details-section {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 25px;
      page-break-inside: avoid;
      border: 1px solid #ddd;
    }

    .details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
    }

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .detail-label {
      font-weight: 700;
      color: #000;
      font-size: 11pt;
    }

    .detail-value {
      font-size: 12pt;
      color: #333;
    }

    /* ===== SUMMARY SECTION ===== */
    .summary-section {
      margin: 25px 0;
      page-break-inside: avoid;
    }

    .section-title {
      font-size: 16pt;
      font-weight: 700;
      color: #000;
      padding-bottom: 8px;
      border-bottom: 3px solid #000;
      margin-bottom: 15px;
      text-transform: uppercase;
      letter-spacing: 1pt;
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 15px;
    }

    .summary-grid-simple {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 15px;
    }

    .summary-card {
      background: white;
      border: 2px solid #000;
      padding: 20px;
      text-align: center;
      border-radius: 0;
    }

    .card-value {
      font-size: 32pt;
      font-weight: 700;
      color: #000;
      line-height: 1.2;
      margin: 15px 0;
    }

    .card-label {
      font-size: 11pt;
      color: #333;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
    }

    /* ===== TABLE SECTION ===== */
    .table-section {
      margin: 25px 0;
      page-break-inside: auto;
    }

    .participants-table {
      width: 100%;
      border-collapse: collapse;
      border: 3px solid #000;
      margin-top: 10px;
    }

    .participants-table th,
    .participants-table td {
      padding: 8pt 6pt;
      border: 1px solid #000;
      text-align: left;
      vertical-align: top;
      font-size: 10pt;
    }

    .table-header-success th {
      background: #000;
      color: white;
      font-weight: 700;
    }

    .table-header-danger th {
      background: #333;
      color: white;
      font-weight: 700;
    }

    .table-row:nth-child(even) {
      background: #f8f9fa;
    }

    .row-number,
    .quantity,
    .allocation {
      text-align: center;
    }

    .participant-name {
      font-weight: 700;
    }

    /* ✅ NEW: Multi-item badge styles */
    .multi-item-badge {
      display: inline-block;
      background: #ffc107;
      color: #000;
      padding: 2pt 6pt;
      border-radius: 3px;
      font-size: 8pt;
      font-weight: 700;
      margin-top: 3px;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
    }

    .item-counter {
      display: inline-block;
      background: #007bff;
      color: white;
      padding: 1pt 4pt;
      border-radius: 2px;
      font-size: 8pt;
      font-weight: 600;
      margin-left: 4px;
    }

    .remarks {
      font-size: 9pt;
      max-width: 120px;
      word-wrap: break-word;
    }

    .no-data {
      text-align: center;
      padding: 30px;
      color: #666;
      font-style: italic;
    }

    /* ===== REMARKS SECTION ===== */
    .remarks-section {
      margin: 25px 0;
      page-break-inside: avoid;
    }

    .remarks-content {
      background: #f5f5f5;
      padding: 15px;
      border-radius: 0;
      border-left: 4px solid #000;
      margin-top: 10px;
      border: 1px solid #ddd;
    }

    /* ===== SIGNATURES ===== */
    .signatures-section {
      margin-top: 50px;
      page-break-inside: avoid;
    }

    .signature-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 50px;
    }

    .signature-box {
      text-align: center;
    }

    .signature-label {
      margin-bottom: 40px;
      font-size: 12pt;
      font-weight: 600;
    }

    .signature-line {
      border-top: 2px solid #000;
      margin: 0 20px 10px 20px;
    }

    .signature-name {
      font-weight: 700;
      font-size: 12pt;
      margin-bottom: 5px;
      text-transform: uppercase;
    }

    .signature-title {
      font-size: 11pt;
      color: #333;
      font-weight: 600;
    }

    /* ===== FOOTER ===== */
    .report-footer {
      margin-top: 30px;
      text-align: center;
    }

    .footer-divider {
      border: none;
      border-top: 1px solid #000;
      margin-bottom: 10px;
    }

    .footer-text {
      font-size: 10pt;
      color: #666;
      font-weight: 500;
    }

    /* ===== PRINT OPTIMIZATIONS ===== */
    @media print {
      body {
        margin: 0;
        padding: 0;
      }

      .report-container {
        padding: 0;
      }

      .header-logo-left {
        width: 230px !important;
        height: 200px !important;
      }

      .header-logo-right {
        width: 160px !important;
        height: 160px !important;
      }

      .header-line {
        font-size: 12pt !important;
        font-weight: 800 !important;
      }

      .main-title {
        font-size: 16pt !important;
        padding: 10pt !important;
        font-weight: 800 !important;
      }

      .program-title {
        font-size: 12pt !important;
        font-weight: 800 !important;
        padding: 8pt 15pt !important;
        letter-spacing: 1pt !important;
      }

      .section-title {
        font-size: 14pt !important;
        font-weight: 800 !important;
      }

      .participants-table th,
      .participants-table td {
        font-size: 8pt !important;
        padding: 4pt 6pt !important;
      }

      .multi-item-badge {
        font-size: 6pt !important;
        padding: 1pt 4pt !important;
      }

      .item-counter {
        font-size: 6pt !important;
        padding: 0.5pt 3pt !important;
      }

      .card-value {
        font-size: 24pt !important;
        font-weight: 800 !important;
      }

      .card-label {
        font-size: 9pt !important;
        font-weight: 600 !important;
      }

      .detail-label,
      .detail-value {
        font-size: 9pt !important;
      }

      .detail-label {
        font-weight: 700 !important;
      }

      .report-header,
      .event-details-section,
      .summary-section,
      .signatures-section {
        page-break-inside: avoid !important;
      }

      .table-row {
        page-break-inside: avoid !important;
      }
    }

    @media screen {
      body {
        background: #f5f5f5;
        padding: 20px;
      }

      .report-container {
        box-shadow: 0 0 20px rgba(0,0,0,0.1);
        border-radius: 8px;
        padding: 30px;
      }
    }
  </style>
`;

// Export the main function
export default printServiceEventReport;