# NeurocatsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**enqueueMood**](NeurocatsApi.md#enqueuemood) | **POST** /api/v1/neurocats/jobs | Queue a mood edit of one of your cat photos |
| [**moodHistory**](NeurocatsApi.md#moodhistory) | **GET** /api/v1/neurocats/jobs | List your recent mood edits |
| [**moodImage**](NeurocatsApi.md#moodimage) | **GET** /api/v1/neurocats/jobs/{id}/image | Download your generated photo |
| [**moodWorkerStatus**](NeurocatsApi.md#moodworkerstatus) | **GET** /api/v1/neurocats/status | Get mood generator availability and queue length |



## enqueueMood

> enqueueMood(authorization, request)

Queue a mood edit of one of your cat photos

### Example

```ts
import {
  Configuration,
  NeurocatsApi,
} from '';
import type { EnqueueMoodRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new NeurocatsApi();

  const body = {
    // string | Bearer token
    authorization: authorization_example,
    // InternalApiNeurocatsMoodRequest | Photo and preset
    request: ...,
  } satisfies EnqueueMoodRequest;

  try {
    const data = await api.enqueueMood(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **authorization** | `string` | Bearer token | [Defaults to `undefined`] |
| **request** | [InternalApiNeurocatsMoodRequest](InternalApiNeurocatsMoodRequest.md) | Photo and preset | |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **202** | Accepted |  -  |
| **400** | Bad Request |  -  |
| **401** | Unauthorized |  -  |
| **404** | Not Found |  -  |
| **409** | Conflict |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## moodHistory

> Array&lt;InternalApiNeurocatsJob&gt; moodHistory(authorization)

List your recent mood edits

### Example

```ts
import {
  Configuration,
  NeurocatsApi,
} from '';
import type { MoodHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new NeurocatsApi();

  const body = {
    // string | Bearer token
    authorization: authorization_example,
  } satisfies MoodHistoryRequest;

  try {
    const data = await api.moodHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **authorization** | `string` | Bearer token | [Defaults to `undefined`] |

### Return type

[**Array&lt;InternalApiNeurocatsJob&gt;**](InternalApiNeurocatsJob.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## moodImage

> Blob moodImage(authorization, id)

Download your generated photo

### Example

```ts
import {
  Configuration,
  NeurocatsApi,
} from '';
import type { MoodImageRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new NeurocatsApi();

  const body = {
    // string | Bearer token
    authorization: authorization_example,
    // number | Job ID
    id: 56,
  } satisfies MoodImageRequest;

  try {
    const data = await api.moodImage(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **authorization** | `string` | Bearer token | [Defaults to `undefined`] |
| **id** | `number` | Job ID | [Defaults to `undefined`] |

### Return type

**Blob**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `image/jpeg`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## moodWorkerStatus

> InternalApiNeurocatsWorkerStatus moodWorkerStatus()

Get mood generator availability and queue length

### Example

```ts
import {
  Configuration,
  NeurocatsApi,
} from '';
import type { MoodWorkerStatusRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new NeurocatsApi();

  try {
    const data = await api.moodWorkerStatus();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**InternalApiNeurocatsWorkerStatus**](InternalApiNeurocatsWorkerStatus.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

