#!/usr/bin/env python3
"""
Backend API Tests for Laudo de Vistoria App
Tests all CRUD operations and PDF generation
"""

import requests
import sys
import json
import base64
from datetime import datetime
import time

class LaudoAPITester:
    def __init__(self, base_url="https://laudo-field.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_laudo_id = None

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        if details:
            print(f"   Details: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else self.api_url
        
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=15)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=15)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True, f"Status: {response.status_code}")
                try:
                    return success, response.json() if response.text else {}
                except:
                    return success, response.content
            else:
                error_detail = f"Expected {expected_status}, got {response.status_code}"
                if response.text:
                    try:
                        error_info = response.json()
                        if 'detail' in error_info:
                            error_detail += f" - {error_info['detail']}"
                    except:
                        error_detail += f" - Response: {response.text[:200]}"
                
                self.log_test(name, False, error_detail)
                return False, {}

        except requests.RequestException as e:
            self.log_test(name, False, f"Network error: {str(e)}")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Unexpected error: {str(e)}")
            return False, {}

    def create_sample_laudo_data(self):
        """Create sample laudo data for testing"""
        # Small test image (1x1 pixel PNG as base64)
        test_image_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
        
        return {
            "contratante": {
                "name": "Construtora Test Ltda",
                "cnpj": "12.345.678/0001-90",
                "address": "Rua das Flores, 123 - São Paulo, SP"
            },
            "contratada": {
                "name": "Engenharia Consultoria Ltda", 
                "address": "Av. Paulista, 1000 - São Paulo, SP",
                "responsible_name": "João Silva Santos",
                "crea": "SP-123456/D"
            },
            "imovel_motivo": {
                "address": "Rua Test, 456 - São Paulo, SP",
                "tipologia": "Imóvel comercial",
                "padrao_construtivo": "Estrutura em alvenaria de blocos cerâmicos",
                "situacao_atual": "Desocupado",
                "finalidade_obra": "Demolição total para nova construção"
            },
            "localization_photos": [
                {
                    "image_data": test_image_base64,
                    "title": "Vista frontal do imóvel",
                    "observations": "Fachada em bom estado de conservação"
                }
            ],
            "confrontantes": [
                {
                    "name": "Loja ABC", 
                    "address": "Rua Test, 454 - São Paulo, SP",
                    "cnpj": "98.765.432/0001-10",
                    "contact": "(11) 99999-9999",
                    "tipologia": "Comércio",
                    "ocupacao": "Em funcionamento",
                    "padrao_construtivo": "Estrutura metálica com fechamento em alvenaria",
                    "condicoes_observadas": "Imóvel em bom estado geral, sem manifestações patológicas aparentes",
                    "position": "direita",
                    "photos": [
                        {
                            "image_data": test_image_base64,
                            "title": "Fachada lateral direita",
                            "observations": "Parede divisória sem fissuras ou trincas"
                        }
                    ]
                }
            ],
            "data_vistoria": "2024-01-15"
        }

    def test_api_health(self):
        """Test if API is accessible"""
        success, _ = self.run_test(
            "API Health Check",
            "GET", 
            "",
            200
        )
        return success

    def test_create_laudo(self):
        """Test laudo creation"""
        sample_data = self.create_sample_laudo_data()
        
        success, response = self.run_test(
            "Create Laudo",
            "POST",
            "laudos",
            200,
            data=sample_data
        )
        
        if success and 'id' in response:
            self.created_laudo_id = response['id']
            print(f"   Created laudo ID: {self.created_laudo_id}")
            
            # Validate response structure
            required_fields = ['id', 'created_at', 'updated_at']
            for field in required_fields:
                if field not in response:
                    self.log_test("Create Laudo - Response Validation", False, f"Missing field: {field}")
                    return False
                    
            self.log_test("Create Laudo - Response Validation", True, "All required fields present")
        
        return success

    def test_get_laudo(self):
        """Test getting a laudo by ID"""
        if not self.created_laudo_id:
            self.log_test("Get Laudo", False, "No laudo ID available - create test may have failed")
            return False
            
        success, response = self.run_test(
            "Get Laudo by ID", 
            "GET",
            f"laudos/{self.created_laudo_id}",
            200
        )
        
        if success:
            # Validate response has all expected data
            expected_sections = ['contratante', 'contratada', 'imovel_motivo', 'localization_photos', 'confrontantes']
            for section in expected_sections:
                if section not in response:
                    self.log_test("Get Laudo - Data Validation", False, f"Missing section: {section}")
                    return False
            
            self.log_test("Get Laudo - Data Validation", True, "All sections present")
            
        return success

    def test_get_nonexistent_laudo(self):
        """Test getting non-existent laudo (should return 404)"""
        success, _ = self.run_test(
            "Get Non-existent Laudo",
            "GET", 
            "laudos/nonexistent-id-12345",
            404
        )
        return success

    def test_list_laudos(self):
        """Test listing all laudos"""
        success, response = self.run_test(
            "List All Laudos",
            "GET",
            "laudos", 
            200
        )
        
        if success:
            if isinstance(response, list):
                self.log_test("List Laudos - Format Validation", True, f"Found {len(response)} laudos")
                
                # If we have laudos, check structure
                if len(response) > 0 and self.created_laudo_id:
                    # Find our created laudo
                    found_laudo = None
                    for laudo in response:
                        if laudo.get('id') == self.created_laudo_id:
                            found_laudo = laudo
                            break
                    
                    if found_laudo:
                        self.log_test("List Laudos - Data Consistency", True, "Created laudo found in list")
                    else:
                        self.log_test("List Laudos - Data Consistency", False, "Created laudo not found in list")
            else:
                self.log_test("List Laudos - Format Validation", False, "Response is not a list")
                
        return success

    def test_update_laudo(self):
        """Test updating a laudo"""
        if not self.created_laudo_id:
            self.log_test("Update Laudo", False, "No laudo ID available")
            return False
            
        updated_data = self.create_sample_laudo_data()
        updated_data['contratante']['name'] = "Construtora Test Updated Ltda"
        updated_data['imovel_motivo']['situacao_atual'] = "Ocupado"
        
        success, response = self.run_test(
            "Update Laudo",
            "PUT", 
            f"laudos/{self.created_laudo_id}",
            200,
            data=updated_data
        )
        
        if success:
            # Verify the update worked
            if response.get('contratante', {}).get('name') == "Construtora Test Updated Ltda":
                self.log_test("Update Laudo - Data Verification", True, "Update reflected in response")
            else:
                self.log_test("Update Laudo - Data Verification", False, "Update not reflected in response")
                
        return success

    def test_generate_pdf(self):
        """Test PDF generation"""
        if not self.created_laudo_id:
            self.log_test("Generate PDF", False, "No laudo ID available")
            return False
            
        print(f"\n🔍 Testing Generate PDF...")
        print(f"   URL: {self.api_url}/laudos/{self.created_laudo_id}/generate-pdf")
        
        try:
            response = requests.post(
                f"{self.api_url}/laudos/{self.created_laudo_id}/generate-pdf",
                timeout=20  # PDF generation can take time
            )
            
            success = response.status_code == 200
            
            if success:
                # Check if response is actually a PDF
                if response.headers.get('content-type') == 'application/pdf':
                    pdf_size = len(response.content)
                    self.log_test("Generate PDF", True, f"PDF generated successfully ({pdf_size} bytes)")
                    
                    # Additional validation - PDF should be substantial size
                    if pdf_size > 1000:  # More than 1KB
                        self.log_test("Generate PDF - Size Validation", True, "PDF has substantial content")
                    else:
                        self.log_test("Generate PDF - Size Validation", False, "PDF size seems too small")
                        
                else:
                    self.log_test("Generate PDF", False, f"Wrong content type: {response.headers.get('content-type')}")
                    
            else:
                error_detail = f"Status {response.status_code}"
                if response.text:
                    error_detail += f" - {response.text[:200]}"
                self.log_test("Generate PDF", False, error_detail)
                
        except Exception as e:
            self.log_test("Generate PDF", False, f"Error: {str(e)}")
            success = False
            
        return success

    def test_delete_laudo(self):
        """Test deleting a laudo"""
        if not self.created_laudo_id:
            self.log_test("Delete Laudo", False, "No laudo ID available")
            return False
            
        success, _ = self.run_test(
            "Delete Laudo",
            "DELETE",
            f"laudos/{self.created_laudo_id}",
            200
        )
        
        if success:
            # Verify deletion - trying to get should return 404
            verify_success, _ = self.run_test(
                "Verify Laudo Deletion",
                "GET",
                f"laudos/{self.created_laudo_id}",
                404
            )
            return verify_success
            
        return success

    def test_delete_nonexistent_laudo(self):
        """Test deleting non-existent laudo (should return 404)"""
        success, _ = self.run_test(
            "Delete Non-existent Laudo", 
            "DELETE",
            "laudos/nonexistent-id-67890",
            404
        )
        return success

def main():
    """Run all backend API tests"""
    print("🚀 Starting Laudo API Backend Tests")
    print("=" * 50)
    
    tester = LaudoAPITester()
    
    # Test sequence
    tests = [
        tester.test_api_health,
        tester.test_create_laudo,
        tester.test_get_laudo,
        tester.test_get_nonexistent_laudo,
        tester.test_list_laudos, 
        tester.test_update_laudo,
        tester.test_generate_pdf,
        tester.test_delete_laudo,
        tester.test_delete_nonexistent_laudo
    ]
    
    # Run tests
    for test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_func.__name__} - CRASHED: {str(e)}")
            tester.tests_run += 1
        
        time.sleep(0.5)  # Small delay between tests
    
    # Print summary
    print("\n" + "=" * 50)
    print("📊 TEST SUMMARY")
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "No tests run")
    
    # Exit code
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All tests PASSED!")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} test(s) FAILED")
        return 1

if __name__ == "__main__":
    sys.exit(main())