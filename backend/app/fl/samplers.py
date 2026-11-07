import torch
from torch.utils.data import Sampler
import numpy as np
from typing import Iterator, List

class PoissonSampler(Sampler[List[int]]):
    """
    Exact Poisson Subsampling:
    Each sample in dataset of size N is included independently in a batch
    with probability q = batch_size / N.
    Generates batches of random size (Binomial(N, q)), satisfying the exact
    mathematical requirement of Subsampled Gaussian Mechanisms in differential privacy.
    """
    def __init__(self, dataset_size: int, sample_rate: float):
        self.dataset_size = dataset_size
        self.sample_rate = sample_rate
        # Expected number of steps per epoch = 1 / q
        self.expected_steps_per_epoch = max(1, int(round(1.0 / sample_rate)))

    def __iter__(self) -> Iterator[List[int]]:
        for _ in range(self.expected_steps_per_epoch):
            # Draw independent Bernoulli trials for all N records
            mask = np.random.uniform(0.0, 1.0, self.dataset_size) < self.sample_rate
            indices = np.where(mask)[0].tolist()
            if indices:  # non-empty batch
                yield indices

    def __len__(self) -> int:
        return self.expected_steps_per_epoch

