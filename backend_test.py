import requests
import sys
import json
import base64
from datetime import datetime

class APITester:
    def __init__(self, base_url="https://laudo-field.preview.emergentagent.com"):
        self.base_url = base_url
        self.api = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if response.content:
                    try:
                        response_data = response.json()
                        print(f"   Response: {type(response_data)} with {len(response_data) if isinstance(response_data, (list, dict)) else 'data'} items")
                    except:
                        print(f"   Response: {len(response.content)} bytes")
            else:
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "got": response.status_code,
                    "error": response.text[:200] if response.text else "No response content"
                })
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Error: {response.text[:200]}")

            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.failed_tests.append({
                "test": name,
                "expected": expected_status,
                "got": "Exception",
                "error": str(e)
            })
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_api_health(self):
        """Test API health check"""
        return self.run_test("API Health Check", "GET", "", 200)

    def test_templates_crud(self):
        """Test complete Templates CRUD operations"""
        
        # 1. List templates (initially empty)
        success, templates = self.run_test("List Templates (empty)", "GET", "templates", 200)
        if not success:
            return False

        # 2. Create default template
        success, response = self.run_test("Initialize Default Template", "POST", "templates/init-default", 200)
        if not success:
            return False

        # 3. List templates (should have default)
        success, templates = self.run_test("List Templates (with default)", "GET", "templates", 200)
        if not success or len(templates) == 0:
            return False

        default_template_id = templates[0]['id']
        print(f"   Default template ID: {default_template_id}")

        # 4. Get specific template
        success, template = self.run_test("Get Template by ID", "GET", f"templates/{default_template_id}", 200)
        if not success:
            return False

        # 5. Create custom template
        custom_template = {
            "name": "Template Personalizado",
            "prefacio": "Prefácio personalizado para testes",
            "objetivo": "Objetivo personalizado",
            "consideracoes_gerais": "Considerações gerais personalizadas",
            "diretrizes": "Diretrizes personalizadas",
            "consideracoes_finais": "Considerações finais personalizadas",
            "is_default": False
        }
        
        success, new_template = self.run_test("Create Custom Template", "POST", "templates", 200, custom_template)
        if not success:
            return False

        custom_template_id = new_template.get('id')
        print(f"   Custom template ID: {custom_template_id}")

        # 6. Update template
        updated_template = custom_template.copy()
        updated_template['name'] = "Template Personalizado Atualizado"
        updated_template['is_default'] = True  # Should make this the new default
        
        success, response = self.run_test("Update Template", "PUT", f"templates/{custom_template_id}", 200, updated_template)
        if not success:
            return False

        # 7. List templates again (should have 2)
        success, templates = self.run_test("List Templates (after update)", "GET", "templates", 200)
        if not success or len(templates) != 2:
            print(f"   Warning: Expected 2 templates, got {len(templates) if templates else 0}")

        # 8. Delete custom template
        success, response = self.run_test("Delete Custom Template", "DELETE", f"templates/{custom_template_id}", 200)
        if not success:
            return False

        # 9. Try to get deleted template (should fail)
        success, response = self.run_test("Get Deleted Template (should fail)", "GET", f"templates/{custom_template_id}", 404)
        if not success:
            return False

        return True

    def test_laudo_with_template(self):
        """Test laudo creation and PDF generation with custom template"""
        
        # Create a test image (small base64)
        test_image = "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD/2Q=="
        
        # Create template first
        template_data = {
            "name": "Template para PDF",
            "prefacio": "Prefácio para geração de PDF",
            "objetivo": "Objetivo para PDF",
            "consideracoes_gerais": "Considerações para PDF",
            "diretrizes": "Diretrizes para PDF",
            "consideracoes_finais": "Considerações finais para PDF",
            "is_default": True
        }
        
        success, template = self.run_test("Create Template for PDF", "POST", "templates", 200, template_data)
        if not success:
            return False

        template_id = template.get('id')

        # Create laudo data
        laudo_data = {
            "contratante": {
                "name": "Empresa Teste LTDA",
                "cnpj": "12.345.678/0001-90",
                "address": "Rua Teste, 123, São Paulo, SP"
            },
            "contratada": {
                "name": "Consultoria Técnica",
                "address": "Av. Paulista, 456, São Paulo, SP",
                "responsible_name": "João Silva",
                "crea": "SP-123456/D"
            },
            "imovel_motivo": {
                "address": "Rua Principal, 789, São Paulo, SP",
                "tipologia": "Residencial",
                "padrao_construtivo": "Médio",
                "situacao_atual": "Ocupado",
                "finalidade_obra": "Reforma"
            },
            "localization_photos": [
                {
                    "image_data": test_image,
                    "title": "Vista da rua",
                    "observations": "Foto tirada da via pública"
                }
            ],
            "confrontantes": [
                {
                    "name": "Vizinho Direita",
                    "address": "Rua Principal, 791",
                    "cnpj": "",
                    "contact": "",
                    "tipologia": "Residencial",
                    "ocupacao": "Ocupado",
                    "padrao_construtivo": "Bom",
                    "condicoes_observadas": "Imóvel em bom estado",
                    "position": "direita",
                    "photos": [
                        {
                            "image_data": test_image,
                            "title": "Lateral direita",
                            "observations": "Parede lateral em bom estado"
                        }
                    ]
                }
            ],
            "data_vistoria": "2024-01-15"
        }

        # Create laudo
        success, laudo = self.run_test("Create Laudo for PDF", "POST", "laudos", 200, laudo_data)
        if not success:
            return False

        laudo_id = laudo.get('id')
        print(f"   Laudo ID: {laudo_id}")

        # Generate PDF with custom template
        success, response = self.run_test(
            "Generate PDF with Template",
            "POST",
            f"laudos/{laudo_id}/generate-pdf?template_id={template_id}",
            200
        )
        if success:
            print(f"   PDF generated successfully (content-type: application/pdf)")

        # Generate PDF with default template (no template_id)
        success, response = self.run_test(
            "Generate PDF with Default Template",
            "POST",
            f"laudos/{laudo_id}/generate-pdf",
            200
        )
        
        return success

    def test_error_cases(self):
        """Test error handling"""
        
        # Try to get non-existent template
        success, _ = self.run_test("Get Non-existent Template", "GET", "templates/invalid-id", 404)
        
        # Try to create template with missing data
        success, _ = self.run_test("Create Invalid Template", "POST", "templates", 422, {})
        
        return True

def main():
    print("🚀 Testing Laudo API - Photo Editor & Templates Functionality")
    print("=" * 60)
    
    tester = APITester()
    
    # Test 1: API Health
    print("\n📡 Testing API Health...")
    if not tester.test_api_health():
        print("❌ API is not responding properly")
        return 1

    # Test 2: Templates CRUD
    print("\n📝 Testing Templates CRUD Operations...")
    if not tester.test_templates_crud():
        print("❌ Templates functionality failed")
    
    # Test 3: Laudo with Templates
    print("\n📄 Testing PDF Generation with Templates...")
    if not tester.test_laudo_with_template():
        print("❌ PDF generation with templates failed")
    
    # Test 4: Error Cases
    print("\n🛡️ Testing Error Handling...")
    tester.test_error_cases()

    # Final Results
    print("\n" + "=" * 60)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.failed_tests:
        print("\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"   - {failure['test']}: Expected {failure['expected']}, got {failure['got']}")
            print(f"     Error: {failure['error']}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"✅ Success Rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())