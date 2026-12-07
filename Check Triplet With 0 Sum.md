## 01. Check Triplet With 0 Sum

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/find-triplets-with-zero-sum/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given an array arr[] of integers, find if it contains a triplet whose sum equals zero.Examples:Input: arr[] = [0, -1, 2, -3, 1]Output: true

#### Examples

##### Example 1

- **Explanation:** The triplet [-5, 3, 2] has a sum equal to zero.

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n^2)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (4)

#### Solution 1 (Python)

- **Submitted:** 2026-12-07 20:34:16
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def findTriplets(self, arr):
        arr.sort()
        result=[]
        for i in range(len(arr)-2):
            left=i+1
            right=len(arr)-1
            while left<right:
                total=arr[i]+arr[left]+arr[right]
                if total==0:
                    return True
                elif total<0:
                    left+=1
                else:
                    right-=1
        return False
```

#### Solution 2 (Python)

- **Submitted:** 2026-12-07 20:34:10
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def findTriplets(self, arr):
        arr.sort()
        result=[]
        for i in range(len(arr)-2):
            left=i+1
            right=len(arr)-1
            while left<right:
                total=arr[i]+arr[left]+arr[right]
                if total==0:
                    return True
                elif total<0:
                    left+=1
                else:
                    right-=1
        return False
```

#### Solution 3 (Python)

- **Submitted:** 2026-12-07 20:33:58
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def findTriplets(self, arr):
        arr.sort()
        result=[]
        for i in range(len(arr)-2):
            left=i+1
            right=len(arr)-1
            while left<right:
                total=arr[i]+arr[left]+arr[right]
                if total==0:
                    return True
                elif total<0:
                    left+=1
                else:
                    right-=1
        return False
```

#### Solution 4 (Python)

- **Submitted:** 2026-12-07 20:33:38
- **Status:** Correct
- **Marks:** 4

```python
class Solution:
    def findTriplets(self, arr):
        arr.sort()
        result=[]
        for i in range(len(arr)-2):
            left=i+1
            right=len(arr)-1
            while left<right:
                total=arr[i]+arr[left]+arr[right]
                if total==0:
                    return True
                elif total<0:
                    left+=1
                else:
                    right-=1
        return False
```

*Generated on: 12/7/2026, 8:34:42 PM*