# Subsidy Program Manager

A web application for managing subsidy distribution programs and tracking item allocations to beneficiaries.

## Features

- **Program Management**: Create and manage subsidy programs with detailed information
- **Beneficiary Selection**: Select and manage beneficiaries from a database
- **Batch Allocation**: Allocate specific inventory batches to beneficiaries
- **Multi-Item Support**: Distribute multiple types of items in a single program
- **Step-by-Step Workflow**: Guided 4-step process for program creation

## Workflow

### Step 1: Program Information
- Enter program title and description
- Set start and end dates
- Specify target barangay

### Step 2: Select Beneficiaries
- Search and filter beneficiaries
- Select individual or all beneficiaries
- View beneficiary details (RSBSA, barangay, contact)

### Step 3: Allocate Items
- Choose items to distribute (Rice, Fertilizer, etc.)
- Select specific batches for each item
- Assign quantities to each beneficiary
- Support for multiple item types in one program

### Step 4: Review & Confirm
- Review all program details
- Confirm beneficiary selection
- Verify item allocations
- Submit program for creation

## Database Structure

Based on Laravel migrations:
- `subsidy_programs`: Main program information
- `program_beneficiaries`: Links programs to beneficiaries
- `program_beneficiary_items`: Item allocations with batch tracking
- `inventories`: Item master data
- `inventory_batches`: Batch-level inventory tracking
- `beneficiary_details`: Beneficiary information

## Mock Data

- 5 sample beneficiaries with RSBSA numbers
- 2 items (Rice and Fertilizer)
- 3 batches per item with availability tracking

Last updated: November 2025