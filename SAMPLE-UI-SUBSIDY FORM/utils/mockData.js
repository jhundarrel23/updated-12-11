const mockBeneficiaries = [
  {
    id: 1,
    name: 'Juan dela Cruz',
    rsbsa: 'RSBSA-001-2025',
    barangay: 'Poblacion',
    contact: '09171234567',
    address: 'Poblacion, Opol, Misamis Oriental'
  },
  {
    id: 2,
    name: 'Maria Santos',
    rsbsa: 'RSBSA-002-2025',
    barangay: 'Bonbon',
    contact: '09187654321',
    address: 'Bonbon, Opol, Misamis Oriental'
  },
  {
    id: 3,
    name: 'Pedro Reyes',
    rsbsa: 'RSBSA-003-2025',
    barangay: 'Taboc',
    contact: '09191112233',
    address: 'Taboc, Opol, Misamis Oriental'
  },
  {
    id: 4,
    name: 'Ana Flores',
    rsbsa: 'RSBSA-004-2025',
    barangay: 'Awang',
    contact: '09203334455',
    address: 'Awang, Opol, Misamis Oriental'
  },
  {
    id: 5,
    name: 'Roberto Garcia',
    rsbsa: 'RSBSA-005-2025',
    barangay: 'Cauyonan',
    contact: '09215556677',
    address: 'Cauyonan, Opol, Misamis Oriental'
  }
];

const mockItems = [
  {
    id: 1,
    name: 'Rice',
    unit: 'kg',
    category: 'aid',
    batches: [
      { id: 1, batchNumber: 'RICE-BATCH-001', available: 500, dateReceived: '2025-01-15', source: 'NFA' },
      { id: 2, batchNumber: 'RICE-BATCH-002', available: 350, dateReceived: '2025-02-01', source: 'DA' },
      { id: 3, batchNumber: 'RICE-BATCH-003', available: 200, dateReceived: '2025-02-15', source: 'LGU' }
    ]
  },
  {
    id: 2,
    name: 'Fertilizer',
    unit: 'bags',
    category: 'aid',
    batches: [
      { id: 4, batchNumber: 'FERT-BATCH-001', available: 100, dateReceived: '2025-01-20', source: 'DA' },
      { id: 5, batchNumber: 'FERT-BATCH-002', available: 75, dateReceived: '2025-02-05', source: 'Provincial Office' },
      { id: 6, batchNumber: 'FERT-BATCH-003', available: 50, dateReceived: '2025-02-20', source: 'Municipal Office' }
    ]
  }
];