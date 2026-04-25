# Postman Collection

This folder contains Postman artifacts for the Narrative Checker API.

## Files

- `narrative-checker.postman_collection.json`: canonical API collection (v2.1 format)
- `local.postman_environment.json`: local environment with `baseUrl` and `apiKey` variables

## Usage

1. Import both files into Postman.
2. Select the `Narrative Checker Local` environment.
3. Set `apiKey` to the local API key value.
4. Run requests in the collection.

## Newman (CI smoke)

```bash
npx newman run apps/api/postman/narrative-checker.postman_collection.json -e apps/api/postman/local.postman_environment.json --bail
```
