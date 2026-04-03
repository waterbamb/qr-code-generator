# QR Code Generator API

Generate QR codes for URLs, text, vCards, WiFi credentials, and more.

## Features

- Multiple QR types: URL, text, vCard, WiFi, email, phone, SMS
- Output formats: PNG (base64) or SVG
- Customizable size and colors
- Pure local processing (no external API calls)

## API Usage

### Endpoint

```
GET /api/index
```

### Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| data | Content to encode (required for text/url) | - |
| type | QR type: text, url, vcard, wifi, email, phone, sms | text |
| format | Output format: png, svg | png |
| width | QR code width in pixels | 300 |
| darkColor | Dark color (hex) | #000000 |
| lightColor | Light color (hex) | #FFFFFF |
| userId | User ID (for billing) | demo |

### vCard Parameters
- name, phone, email, organization, url, address

### WiFi Parameters
- ssid, password, security (WPA/WEP/nopass), hidden (true/false)

## Examples

### URL QR Code
```
GET /api/index?type=url&data=https://example.com&demo=true
```

### WiFi QR Code
```
GET /api/index?type=wifi&ssid=MyWiFi&password=secret123&demo=true
```

### vCard QR Code
```
GET /api/index?type=vcard&name=John Doe&phone=+1234567890&email=john@example.com&demo=true
```

### Custom Colors
```
GET /api/index?data=Hello&darkColor=%230066CC&lightColor=%23FFFFFF&demo=true
```

## Pricing

$0.03 per generation
