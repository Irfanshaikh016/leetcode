## 01. Selection Sort

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/selection-sort/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given an array arr[], use selection sort to sort arr[] in increasing order.Examples :Input: arr[] = [4, 1, 3, 9, 7]

#### Examples

##### Example 1

- **Output:**
```text
[14, 20, 30, 31, 38]
```
- **Explanation:** Maintain sorted (in bold) and unsorted subarrays. Select 1. Array becomes 1 4 3 9 7. Select 3. Array becomes 1 3 4 9 7. Select 4. Array becomes 1 3 4 9 7. Select 7. Array becomes 1 3 4 7 9. Select 9. Array becomes 1 3 4 7 9.Input: arr[] = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n^2)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (3)

#### Solution 1 (Python)

- **Submitted:** 2026-12-15 19:19:53
- **Status:** Correct
- **Marks:** 0

```python
class Solution: 
    def selectionSort(self, arr):
        for i in range(1,len(arr)):
            j=i
            while j > 0 and arr[j]<arr[j-1]:
                arr[j],arr[j-1]=arr[j-1],arr[j]
                j-=1
        return arr
```

#### Solution 2 (Python)

- **Submitted:** 2026-12-15 19:19:48
- **Status:** Correct
- **Marks:** 0

```python
class Solution: 
    def selectionSort(self, arr):
        for i in range(1,len(arr)):
            j=i
            while j > 0 and arr[j]<arr[j-1]:
                arr[j],arr[j-1]=arr[j-1],arr[j]
                j-=1
        return arr
```

#### Solution 3 (Python)

- **Submitted:** 2026-12-15 19:19:41
- **Status:** Correct
- **Marks:** 2

```python
class Solution: 
    def selectionSort(self, arr):
        for i in range(1,len(arr)):
            j=i
            while j > 0 and arr[j]<arr[j-1]:
                arr[j],arr[j-1]=arr[j-1],arr[j]
                j-=1
        return arr
```

*Generated on: 12/15/2026, 7:19:59 PM*