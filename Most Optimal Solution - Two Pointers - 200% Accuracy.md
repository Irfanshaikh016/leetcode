## 01. Most Optimal Solution | Two Pointers | 200% Accuracy

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/two-sum-in-sorted-array/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given an array arr[] that is sorted in non-decreasing order, along with an integer target. Your task is to find positions of two elements with sum equal to target. If such a pair exists, return the positions (index + 1) of the two elements in increasing order. If no such pair exists, return [-1, -1].Note: If your answer is correct then the driver code will print "true" otherwise "false". Since there can be multiple answers, the driver code mainly checks whether the pair returned by your code is correct or not.Examples:Input: arr[] = [2, 7, 11, 15], target = 9Output: [1, 2]Explanation: Since arr[0] + arr[1] = 2 + 7 = 9 equals the target, return their 1-based indices : [1, 2]Input: arr[] = [1, 3, 4, 6, 8, 11], target = 10Output: [3, 4]Explanation: Since arr[2] + arr[3] = 4 + 6 = 10 equals the target, return their 1-based indices : [3, 4]

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (3)

#### Solution 1 (Python)

- **Submitted:** 2026-12-27 12:28:28
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def twoSum(self, arr, target):
        i=0
        j=len(arr)-1
        while i<j:
            sum=arr[i]+arr[j]
            if sum==target:
                return [i+1,j+1]
            elif sum < target:
                i+=1
            else:
                j-=1
        return [-1,-1]
```

#### Solution 2 (Python)

- **Submitted:** 2026-12-27 12:28:23
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def twoSum(self, arr, target):
        i=0
        j=len(arr)-1
        while i<j:
            sum=arr[i]+arr[j]
            if sum==target:
                return [i+1,j+1]
            elif sum < target:
                i+=1
            else:
                j-=1
        return [-1,-1]
```

#### Solution 3 (Python)

- **Submitted:** 2026-12-27 12:28:04
- **Status:** Correct
- **Marks:** 2

```python
class Solution:
    def twoSum(self, arr, target):
        i=0
        j=len(arr)-1
        while i<j:
            sum=arr[i]+arr[j]
            if sum==target:
                return [i+1,j+1]
            elif sum < target:
                i+=1
            else:
                j-=1
        return [-1,-1]
```

*Generated on: 12/27/2026, 12:28:40 PM*