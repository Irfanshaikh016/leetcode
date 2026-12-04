## 01. Segregate 0s and 1s

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/segregate-0s-and-1s5106/1)

### Problem Description

**Task:** Given an array arr[] consisting of only 0's and 1's. Modify the array in-place to segregate 0s onto the left side and 1s onto the right side of the array. Examples :Input: arr[] = [0, 1, 0, 1, 0, 0, 1, 1, 1, 0]

#### Examples

##### Example 1

- **Output:**
```text
[1, 1]
```
- **Explanation:** There are no 0s in the given array, so the modified array is [1, 1]

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (5)

#### Solution 1 (Python)

- **Submitted:** 2026-12-04 19:54:49
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def segregate0and1(self, arr):
        i = 0
        j=len(arr)-1
        
        while i<j:
            if arr[i]==0:
                i+=1
            elif arr[j]==1:
                j-=1
            else:
                arr[i],arr[j]=arr[j],arr[i]
```

#### Solution 2 (Python)

- **Submitted:** 2026-12-04 19:54:39
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def segregate0and1(self, arr):
        i = 0
        j=len(arr)-1
        
        while i<j:
            if arr[i]==0:
                i+=1
            elif arr[j]==1:
                j-=1
            else:
                arr[i],arr[j]=arr[j],arr[i]
```

#### Solution 3 (Python)

- **Submitted:** 2026-12-04 19:54:25
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def segregate0and1(self, arr):
        i = 0
        j=len(arr)-1
        
        while i<j:
            if arr[i]==0:
                i+=1
            elif arr[j]==1:
                j-=1
            else:
                arr[i],arr[j]=arr[j],arr[i]
```

#### Solution 4 (Python)

- **Submitted:** 2026-12-04 19:54:16
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def segregate0and1(self, arr):
        i = 0
        j=len(arr)-1
        
        while i<j:
            if arr[i]==0:
                i+=1
            elif arr[j]==1:
                j-=1
            else:
                arr[i],arr[j]=arr[j],arr[i]
```

#### Solution 5 (Python)

- **Submitted:** 2026-12-04 19:52:30
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def segregate0and1(self, arr):
        i = 0
        j=len(arr)-1
        
        while i<j:
            if arr[i]==0:
                i+=1
            elif arr[j]==1:
                j-=1
            else:
                arr[i],arr[j]=arr[j],arr[i]
```

*Generated on: 12/4/2026, 7:55:06 PM*