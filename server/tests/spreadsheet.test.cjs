const {test}=require('node:test');const assert=require('node:assert/strict');
test('updated spreadsheet dependency generates a readable product template',()=>{
 const XLSX=require('xlsx');const {createProductTemplateBuffer,PRODUCT_IMPORT_COLUMNS}=require('../src/services/productExcelImport');
 const buffer=createProductTemplateBuffer();assert.ok(Buffer.isBuffer(buffer));
 const workbook=XLSX.read(buffer,{type:'buffer'});assert.ok(workbook.Sheets.Products);assert.ok(workbook.Sheets['Field Help']);
 assert.deepEqual(XLSX.utils.sheet_to_json(workbook.Sheets.Products,{header:1})[0],PRODUCT_IMPORT_COLUMNS);
});
